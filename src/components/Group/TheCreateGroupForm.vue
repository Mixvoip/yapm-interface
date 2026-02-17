<script setup lang="ts">
import { isAxiosError } from "axios";
import { QInput, useQuasar } from "quasar";
import { handleGenericAxiosError } from "src/functions/handle-generic-axios-error";
import { max180CharsRule } from "src/functions/validation-rules/max-180-chars-rule";
import { requiredRule } from "src/functions/validation-rules/required-rule";
import GroupService from "src/services/GroupService";
import UserService from "src/services/UserService";
import type { CreateGroupRequest } from "src/types/Requests/Group/CreateGroupRequest";
import type { GetUsersListResponse } from "src/types/Responses/User/GetUsersListResponse";
import { NOTIFICATION_POSITION } from "src/utils/notification-defaults";
import { computed, onMounted, ref } from "vue";

/* ============ PROPS ============ */

/* ============ EMITS ============ */

const emit = defineEmits<{ success: [] }>();

/* ========= LOCAL SCOPE ========= */

const { notify } = useQuasar();

const managerRule = (val: number[]) => val.length > 0 || "At least one manager required";

/* ============= REFS ============ */

const form = ref<CreateGroupRequest>({
  name: "",
  managers: [],
  users: [],
});

const loading = ref(false);
const users = ref<GetUsersListResponse>([]);
const loadingUsers = ref(false);
const nameInput = ref<QInput | null>(null);
const serverValidationError = ref<string | null>(null);

const nameRules = [
  requiredRule,
  max180CharsRule,
  () => (serverValidationError.value !== null ? serverValidationError.value : true),
];

const filteredUsers = computed(() => {
  const managerIds = new Set(form.value.managers);
  return users.value.filter((user) => !managerIds.has(user.id));
});

const filteredManagers = computed(() => {
  const userIds = new Set(form.value.users);
  return users.value.filter((u) => !userIds.has(u.id));
});

/* ============ HOOKS ============ */

onMounted(() => {
  void loadUsers();
});

/* =========== METHODS =========== */

async function loadUsers(search = "") {
  loadingUsers.value = true;
  users.value = [];

  try {
    const res = await UserService.getUsersList(search, true);
    users.value = res.data;
  } catch (err) {
    handleGenericAxiosError(err);
  } finally {
    loadingUsers.value = false;
  }
}

function filterUsers(val: string, update: (fn: () => void) => void) {
  update(() => {
    void loadUsers(val);
  });
}

async function submit() {
  loading.value = true;
  serverValidationError.value = null;

  try {
    await GroupService.createGroup(form.value);
    notify({ type: "positive", message: "Group created successfully", position: NOTIFICATION_POSITION });
    emit("success");
  } catch (err) {
    if (isAxiosError(err) && err.response?.status === 409) {
      serverValidationError.value = "A group with this name already exists.";
      void nameInput.value?.validate();
      return;
    }
    handleGenericAxiosError(err);
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <my-q-card>
    <q-card-section>
      <h6>Create a new group</h6>
    </q-card-section>
    <q-card-section>
      <my-q-form @submit.prevent="submit" class="q-gutter-y-sm">
        <q-input
          v-model="form.name"
          ref="nameInput"
          autofocus
          label="Name"
          type="text"
          lazy-rules="ondemand"
          :rules="nameRules"
          maxlength="180"
          counter
          filled
          @update:model-value="serverValidationError = null"
        />

        <q-select
          v-model="form.managers"
          :options="filteredManagers"
          label="Managers"
          option-label="username"
          option-value="id"
          use-chips
          multiple
          emit-value
          map-options
          use-input
          filled
          bottom-slots
          :loading="loadingUsers"
          popup-content-class="select-list-popup"
          lazy-rules="ondemand"
          :rules="[managerRule]"
          @filter="filterUsers"
        />

        <q-select
          v-model="form.users"
          :options="filteredUsers"
          label="Users"
          option-label="username"
          option-value="id"
          use-chips
          multiple
          emit-value
          map-options
          use-input
          :loading="loadingUsers"
          filled
          bottom-slots
          popup-content-class="select-list-popup"
          @filter="filterUsers"
        />

        <q-card-actions align="right">
          <slot name="append-action"></slot>
          <my-q-btn label="Create" type="submit" color="primary" :loading="loading" />
        </q-card-actions>
      </my-q-form>
    </q-card-section>
  </my-q-card>
</template>

<style scoped lang="scss">
.q-card {
  width: 400px;
}
</style>
