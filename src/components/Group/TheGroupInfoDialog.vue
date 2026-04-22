<script setup lang="ts">
import PasswordConfirmationDialog from "components/Auth/PasswordConfirmationDialog.vue";
import { type QSelectOption, useQuasar } from "quasar";
import { buildAuthData, usePasswordAccess } from "src/composables/usePasswordAccess";
import { handleGenericAxiosError } from "src/functions/handle-generic-axios-error";
import GroupService from "src/services/GroupService";
import UserService from "src/services/UserService";
import type { GroupWithUsersAndMangers } from "src/types/Group/GroupWithUsersAndMangers";
import type { PatchGroupRequest } from "src/types/Requests/Group/PatchGroupRequest";
import type { UserMinimised } from "src/types/User/UserMinimised";
import { NOTIFICATION_POSITION } from "src/utils/notification-defaults";
import type { AuthMaterial } from "stores/auth-store";
import { useAuthStore } from "stores/auth-store";
import { computed, ref } from "vue";

/* ============ PROPS ============ */

const modelValue = defineModel<boolean>({ required: true });
const props = defineProps<{ groupId: string }>();

/* ============ EMITS ============ */

const emit = defineEmits<{ groupUpdated: [] }>();

/* ========= LOCAL SCOPE ========= */

interface PatchRequest {
  users?: string[];
  managers?: string[];
}

const { notify } = useQuasar();
const auth = useAuthStore();
const passwordAccess = usePasswordAccess();
let unchangedGroupInfo: GroupWithUsersAndMangers | null = null;

/* ============= REFS ============ */

const loading = ref(false);
const groupInfo = ref<GroupWithUsersAndMangers | null>(null);
const users = ref<QSelectOption<UserMinimised>[]>([]);
const selectedUsers = ref<QSelectOption<UserMinimised>[]>([]);
const managers = ref<QSelectOption<UserMinimised>[]>([]);
const selectedManagers = ref<QSelectOption<UserMinimised>[]>([]);
const confirmDeletion = ref(false);
let confirmTimeout: ReturnType<typeof setTimeout> | undefined = undefined;

const isAdmin = computed(() => auth.isAdmin);
const isGroupManager = computed(() => auth.managedGroupIds?.includes(props.groupId) ?? false);

/* =========== METHODS =========== */

async function loadGroupInfo() {
  loading.value = true;
  groupInfo.value = null;
  unchangedGroupInfo = null;
  selectedUsers.value = [];
  selectedManagers.value = [];

  try {
    const res = await GroupService.getGroup(props.groupId);
    unchangedGroupInfo = structuredClone(res.data);
    groupInfo.value = res.data;
    selectedUsers.value = usersToOptions(groupInfo.value.users);
    selectedManagers.value = usersToOptions(groupInfo.value.managers);
  } catch (err) {
    handleGenericAxiosError(err);
  } finally {
    loading.value = false;
  }
}

async function loadUsers(search = "") {
  users.value = [];
  loading.value = true;

  try {
    const res = await UserService.getUsersList(search, true);
    let allUserOptions = usersToOptions(res.data);

    if (isAdmin.value && groupInfo.value !== null) {
      if (!isGroupManager.value) {
        const groupUserIds = new Set(groupInfo.value.users.map((u) => u.id));
        allUserOptions = allUserOptions.filter((option) => groupUserIds.has(option.value.id));
      }

      managers.value = allUserOptions;
    }

    users.value = allUserOptions;
  } catch (err) {
    handleGenericAxiosError(err);
  } finally {
    loading.value = false;
  }
}

function filterUsers(val: string, update: (fn: () => void) => void) {
  update(() => {
    void loadUsers(val);
  });
}

function usersToOptions(users: UserMinimised[]): QSelectOption<UserMinimised>[] {
  const options: QSelectOption<UserMinimised>[] = [];
  users.forEach((user) => {
    const option: QSelectOption<UserMinimised> = {
      value: user,
      label: user.username,
    };
    options.push(option);
  });
  return options;
}

function beforeShow() {
  void loadGroupInfo().then(() => loadUsers());
}

function hasChanges(): boolean {
  if (groupInfo.value === null || unchangedGroupInfo === null) {
    return false;
  }

  const currentUserIds = selectedUsers.value.map((option) => option.value.id);
  const originalUserIds = unchangedGroupInfo.users.map((user) => user.id);
  const userIdsChanged = JSON.stringify(currentUserIds) !== JSON.stringify(originalUserIds);

  const currentManagerIds = selectedManagers.value.map((o) => o.value.id);
  const originalManagerIds = unchangedGroupInfo.managers.map((u) => u.id);
  const managerIdsChanged = JSON.stringify(currentManagerIds) !== JSON.stringify(originalManagerIds);

  return (
    (isAdmin.value && (userIdsChanged || managerIdsChanged)) ||
    (isGroupManager.value && !isAdmin.value && userIdsChanged)
  );
}

async function executePatchWithPassword(authMaterial: AuthMaterial): Promise<void> {
  if (groupInfo.value === null || unchangedGroupInfo === null) {
    throw new Error("Group information not loaded");
  }

  const patchRequest: PatchRequest = {};

  const currentUserIds = selectedUsers.value.map((option) => option.value.id);
  const originalUserIds = unchangedGroupInfo.users.map((user) => user.id);
  const userIdsChanged = JSON.stringify(currentUserIds) !== JSON.stringify(originalUserIds);

  const currentManagerIds = selectedManagers.value.map((o) => o.value.id);
  const originalManagerIds = unchangedGroupInfo.managers.map((u) => u.id);
  const managerIdsChanged = JSON.stringify(currentManagerIds) !== JSON.stringify(originalManagerIds);

  if (isAdmin.value && userIdsChanged) {
    patchRequest.users = currentUserIds;
  }

  if (isAdmin.value && managerIdsChanged) {
    patchRequest.managers = currentManagerIds;
  }

  if (isGroupManager.value && !isAdmin.value && userIdsChanged) {
    patchRequest.users = currentUserIds;
  }

  if (Object.keys(patchRequest).length === 0) {
    return;
  }

  const authData = await buildAuthData(authMaterial);
  const groupPatchRequest: PatchGroupRequest = {
    users: patchRequest.users ?? undefined,
    managers: patchRequest.managers ?? undefined,
    authData,
  };

  const res = await GroupService.patchGroup(props.groupId, groupPatchRequest);
  unchangedGroupInfo = structuredClone(res.data);
  groupInfo.value = res.data;
}

async function submitPatch(): Promise<void> {
  if (!hasChanges()) {
    onSave();
    return;
  }

  loading.value = true;

  try {
    await passwordAccess.executePasswordProtectedOperation(`group-${props.groupId}`, executePatchWithPassword, {
      title: "Update Group",
      subtitle: `Enter your password to update the group "${groupInfo.value?.name}"`,
      onSuccess: () => {
        onSave();
      },
      onError: (error) => {
        console.error("Failed to update group:", error);
      },
    });
  } catch (error) {
    // Error handling is done in the composable
    console.error("Failed to update group:", error);
  } finally {
    loading.value = false;
  }
}

function onSave() {
  notify({ type: "positive", message: "Group edited successfully", position: NOTIFICATION_POSITION });
  modelValue.value = false;
  emit("groupUpdated");
}

async function handleDeleteClick() {
  if (!confirmDeletion.value) {
    confirmDeletion.value = true;

    confirmTimeout = setTimeout(() => {
      confirmDeletion.value = false;
    }, 3000);
    return;
  }

  confirmDeletion.value = false;
  clearTimeout(confirmTimeout);

  loading.value = true;

  try {
    await passwordAccess.executePasswordProtectedOperation(`group-${props.groupId}`, executeDeleteWithPassword, {
      title: "Delete Group",
      subtitle: `Enter your password to delete the group "${groupInfo.value?.name}"`,
      allowCaching: false,
      onSuccess: () => {
        notify({ type: "positive", message: "Group deleted successfully", position: NOTIFICATION_POSITION });
        modelValue.value = false;
        emit("groupUpdated");
      },
      onError: (error) => {
        console.error("Failed to delete group:", error);
      },
    });
  } catch (err) {
    handleGenericAxiosError(err);
  } finally {
    loading.value = false;
  }
}

async function executeDeleteWithPassword(authMaterial: AuthMaterial): Promise<void> {
  const authData = await buildAuthData(authMaterial);
  await GroupService.deleteGroup(props.groupId, authData);
}
</script>

<template>
  <q-dialog v-model="modelValue" :loading="loading" @before-show="beforeShow">
    <my-q-card>
      <q-card-section>
        <h6>
          Edit group <strong>{{ groupInfo?.name }}</strong>
        </h6>
      </q-card-section>

      <q-card-section v-if="isAdmin">
        <q-select
          v-model="selectedManagers"
          label="Managers"
          multiple
          :options="managers"
          use-chips
          use-input
          filled
          bottom-slots
          popup-content-class="select-list-popup"
          @filter="filterUsers"
        />
      </q-card-section>

      <q-card-section>
        <q-select
          v-model="selectedUsers"
          label="Users"
          multiple
          :options="users"
          use-chips
          use-input
          filled
          bottom-slots
          popup-content-class="select-list-popup"
          @filter="filterUsers"
        />
      </q-card-section>

      <q-card-actions align="right" class="q-pa-md">
        <my-q-btn
          v-if="isAdmin"
          :label="confirmDeletion ? 'Confirm' : 'Delete'"
          :color="confirmDeletion ? 'warning' : 'negative'"
          :disable="loading"
          :loading="loading"
          @click="handleDeleteClick"
        />

        <q-space />

        <my-q-btn v-close-popup flat label="Close" :disable="loading" />
        <my-q-btn label="Save" color="primary" :loading="loading" @click="submitPatch" />
      </q-card-actions>
    </my-q-card>
  </q-dialog>

  <PasswordConfirmationDialog
    v-model="passwordAccess.isDialogOpen.value"
    :title="passwordAccess.dialogTitle.value"
    :subtitle="passwordAccess.dialogSubtitle.value"
    :is-loading="passwordAccess.isLoading.value"
    :allow-caching="passwordAccess.dialogAllowCaching.value"
    :show-passkey-option="passwordAccess.showPasskeyOption.value"
    :passkey-loading="passwordAccess.passkeyLoading.value"
    @password-entered="passwordAccess.handlePasswordEntered"
    @passkey-requested="passwordAccess.handlePasskeyRequested"
    @cancel-password-request="loading = false"
  />
</template>

<style scoped lang="scss">
.q-card {
  width: 400px;
}
</style>
