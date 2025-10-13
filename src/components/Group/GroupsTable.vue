<script setup lang="ts">
import DateWithInfo from "components/DateWithInfo.vue";
import TheCreateGroupDialog from "components/Group/TheCreateGroupDialog.vue";
import TheGroupInfoDialog from "components/Group/TheGroupInfoDialog.vue";
import { type QTableColumn } from "quasar";
import { handleGenericAxiosError } from "src/functions/handle-generic-axios-error";
import GroupService from "src/services/GroupService";
import type { GroupWithUserCount } from "src/types/Group/GroupWithUserCount";
import type { GetGroupsTableResponse } from "src/types/Responses/Group/GetGroupsTableResponse";
import { useAuthStore } from "stores/auth-store";
import { onMounted, ref } from "vue";

/* ============ PROPS ============ */

/* ============ EMITS ============ */

/* ========= LOCAL SCOPE ========= */

const auth = useAuthStore();
const columns: QTableColumn<GetGroupsTableResponse[number]>[] = [
  { name: "actions", label: "", field: "id", align: "center" },
  { name: "name", label: "Name", field: "name", align: "left" },
  { name: "managers", label: "Managers", field: "managers", align: "left" },
  { name: "count", label: "User count", field: "userCount", align: "center" },
  { name: "created", label: "Created", field: "createdAt", align: "left" },
  { name: "updated", label: "Updated", field: "updatedAt", align: "left" },
];

/* ============= REFS ============ */

const rows = ref<GetGroupsTableResponse>([]);
const search = ref("");
const loading = ref(false);
const showGroupCreateDialog = ref(false);
const showGroupInfoDialog = ref(false);
const selectedGroupId = ref("");

/* ============ HOOKS ============ */

onMounted(() => {
  void loadGroups();
});

/* =========== METHODS =========== */

function showDetails(row: GroupWithUserCount) {
  selectedGroupId.value = row.id;
  showGroupInfoDialog.value = true;
}

async function loadGroups(search = "") {
  rows.value = [];
  loading.value = true;

  try {
    const response = await GroupService.getGroupsTable(search);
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
    title="Groups"
    :rows="rows"
    :loading="loading"
    :columns="columns"
    row-key="id"
    flat
    bordered
    hide-pagination
    :rows-per-page-options="[0]"
    table-class="q-table-sticky-headers"
    table-style="max-height: 780px"
    loading-label="Loading groups ..."
    no-data-label="No groups found"
    class="q-ma-md"
  >
    <template #top>
      <q-input
        v-model="search"
        label="Search groups"
        debounce="300"
        dense
        filled
        clearable
        @update:model-value="loadGroups($event as string)"
        @clear="loadGroups()"
      >
        <template #append>
          <q-icon name="search" />
        </template>
      </q-input>

      <q-space />

      <my-q-btn v-if="auth.isAdmin" label="Add Group" color="primary" @click="showGroupCreateDialog = true" />
    </template>

    <template #header="props">
      <q-tr>
        <q-th v-for="col in props.cols" :key="col.name" :props="props" :auto-width="col.name === 'actions'">
          {{ col.label }}
        </q-th>
      </q-tr>
    </template>

    <template #body="props">
      <q-tr :props="props">
        <q-td v-for="col in props.cols" :key="col.name" :props="props">
          <template v-if="col.name === 'actions'">
            <q-btn flat round dense color="primary" icon="visibility" size="sm" @click="showDetails(props.row)">
              <q-tooltip>Show Details</q-tooltip>
            </q-btn>
          </template>

          <template v-else-if="col.name === 'created'">
            <DateWithInfo :date="props.row.createdAt" :user="props.row.createdBy" />
          </template>

          <template v-else-if="col.name === 'managers'">
            <div class="text-truncate">
              <template v-for="(user, index) in props.row.managers.slice(0, 3)" :key="user.id">
                {{ user.username }}<span v-if="index < props.row.managers.slice(0, 3).length - 1">, </span>
              </template>
              <span v-if="props.row.managers.length > 3" class="text-accent">
                +{{ props.row.managers.length - 3 }} more
                <q-tooltip>
                  <div v-for="user in props.row.managers" :key="user.id">{{ user.username }}</div>
                </q-tooltip>
              </span>
            </div>
          </template>

          <template v-else-if="col.name === 'updated'">
            <DateWithInfo :date="props.row.updatedAt" :user="props.row.updatedBy" />
          </template>

          <template v-else>{{ col.value }}</template>
        </q-td>
      </q-tr>
    </template>
  </q-table>

  <TheGroupInfoDialog v-model="showGroupInfoDialog" :group-id="selectedGroupId" @group-updated="loadGroups(search)" />
  <TheCreateGroupDialog v-model="showGroupCreateDialog" @group-created="loadGroups(search)" />
</template>

<style scoped lang="scss"></style>
