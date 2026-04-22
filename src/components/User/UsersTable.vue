<script setup lang="ts">
import DateWithInfo from "components/DateWithInfo.vue";
import TheCreateUserDialog from "components/User/TheCreateUserDialog.vue";
import TheUserInfoDialog from "components/User/TheUserInfoDialog.vue";
import { type QTableColumn } from "quasar";
import { handleGenericAxiosError } from "src/functions/handle-generic-axios-error";
import UserService from "src/services/UserService";
import type { GroupMinimised } from "src/types/Group/GroupMinimised";
import type { GetUsersTableResponse } from "src/types/Responses/User/GetUsersTableResponse";
import type { UserWithGroups } from "src/types/User/UserWithGroups";
import { onMounted, ref } from "vue";

/* ============ PROPS ============ */

/* ============ EMITS ============ */

/* ========= LOCAL SCOPE ========= */

const columns: QTableColumn<GetUsersTableResponse[number]>[] = [
  { name: "actions", label: "", field: "id", align: "center" },
  { name: "username", label: "Username", field: "username", align: "left" },
  { name: "email", label: "Email", field: "email", align: "left" },
  { name: "groups", label: "Groups", field: "groups", align: "left" },
  { name: "admin", label: "Admin", field: "admin", align: "center" },
  { name: "verified", label: "Verified", field: "verified", align: "center" },
  { name: "active", label: "Active", field: "active", align: "center" },
  { name: "created", label: "Created", field: "createdAt", align: "left" },
  { name: "updated", label: "Updated", field: "updatedAt", align: "left" },
];

/* ============= REFS ============ */

const rows = ref<GetUsersTableResponse>([]);
const loading = ref(false);
const search = ref("");
const showUserCreateDialog = ref(false);
const showUserInfoDialog = ref(false);
const selectedUserId = ref("");

/* ============ HOOKS ============ */

onMounted(() => {
  void loadUsers();
});

/* =========== METHODS =========== */

function showDetails(row: UserWithGroups) {
  selectedUserId.value = row.id;
  showUserInfoDialog.value = true;
}

async function loadUsers(search = "") {
  rows.value = [];
  loading.value = true;
  try {
    const response = await UserService.getUsersTable(search);
    rows.value = response.data;
  } catch (err) {
    handleGenericAxiosError(err);
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <q-table
    title="Users"
    :rows="rows"
    :loading="loading"
    :columns="columns"
    row-key="id"
    flat
    bordered
    hide-pagination
    :rows-per-page-options="[0]"
    table-class="q-table-sticky-headers"
    table-style="max-height: 80vh"
    loading-label="Loading users ..."
    no-data-label="No users found"
    class="q-ma-md"
  >
    <template #top>
      <q-input
        v-model="search"
        label="Search users"
        debounce="300"
        dense
        filled
        clearable
        @update:model-value="loadUsers($event as string)"
        @clear="loadUsers()"
      >
        <template #append>
          <q-icon name="search" />
        </template>
      </q-input>

      <q-space />

      <my-q-btn label="Add User" color="primary" @click="showUserCreateDialog = true" />
    </template>

    <template #header="props">
      <q-tr>
        <q-th v-for="col in props.cols" :key="col.name" :props="props" :auto-width="col.name === 'actions'">
          {{ col.label }}
        </q-th>
      </q-tr>
    </template>

    <template #body="props">
      <q-tr
        :props="props"
        :class="[!props.row.verified ? 'text-italic text-grey-6' : '', !props.row.active ? 'blocked-row' : '']"
      >
        <q-td v-for="col in props.cols" :key="col.name" :props="props">
          <template v-if="col.name === 'actions'">
            <q-btn flat round dense color="primary" icon="visibility" size="sm" @click="showDetails(props.row)">
              <q-tooltip>Show Details</q-tooltip>
            </q-btn>
          </template>

          <template v-else-if="col.name === 'username'">
            {{ col.value }}
          </template>

          <template v-else-if="col.name === 'groups'">
            <div class="text-truncate maxSize">
              <template
                v-for="(group, index) in props.row.groups.filter((g: GroupMinimised) => !g.private).slice(0, 3)"
                :key="group.id"
              >
                {{ group.name }}
                <span v-if="index < props.row.groups.filter((g: GroupMinimised) => !g.private).slice(0, 3).length - 1">
                  ,
                </span>
              </template>
              <span v-if="props.row.groups.filter((g: GroupMinimised) => !g.private).length > 3" class="text-accent">
                +{{ props.row.groups.filter((g: GroupMinimised) => !g.private).length - 3 }} more
                <q-tooltip>
                  <div v-for="group in props.row.groups.filter((g: GroupMinimised) => !g.private)" :key="group.id">
                    {{ group.name }}
                  </div>
                </q-tooltip>
              </span>
            </div>
          </template>

          <template v-else-if="col.name === 'created'">
            <DateWithInfo :date="props.row.createdAt" :user="props.row.createdBy" />
          </template>

          <template v-else-if="col.name === 'updated'">
            <DateWithInfo :date="props.row.updatedAt" :user="props.row.updatedBy" />
          </template>

          <template v-else-if="['admin', 'verified', 'active'].indexOf(col.name) !== -1">
            <q-icon :name="col.value ? 'check_circle' : 'cancel'" :color="col.value ? 'positive' : 'negative'" />
          </template>

          <template v-else>{{ col.value }}</template>
        </q-td>
      </q-tr>
    </template>
  </q-table>

  <TheUserInfoDialog v-model="showUserInfoDialog" :user-id="selectedUserId" @user-updated="loadUsers(search)" />
  <TheCreateUserDialog v-model="showUserCreateDialog" @user-created="loadUsers(search)" />
</template>

<style scoped lang="scss">
.maxSize {
  max-width: 200px;
}

:deep(.blocked-row) {
  background-color: rgba($negative, 0.08);

  @media (prefers-color-scheme: dark) {
    background-color: rgba($dark-negative, 0.15);
  }
}
</style>
