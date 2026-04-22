<script setup lang="ts">
import PasswordConfirmationDialog from "components/Auth/PasswordConfirmationDialog.vue";
import { storeToRefs } from "pinia";
import { type QSelectOption, useQuasar } from "quasar";
import { buildAuthData, usePasswordAccess } from "src/composables/usePasswordAccess";
import { handleGenericAxiosError } from "src/functions/handle-generic-axios-error";
import GroupService from "src/services/GroupService";
import UserService from "src/services/UserService";
import type { GroupMinimised } from "src/types/Group/GroupMinimised";
import type { PatchUserRequest } from "src/types/Requests/User/PatchUserRequest";
import type { UserWithGroups } from "src/types/User/UserWithGroups";
import { NOTIFICATION_POSITION } from "src/utils/notification-defaults";
import { useAuthStore } from "stores/auth-store";
import { ref } from "vue";

/* ============ PROPS ============ */

const modelValue = defineModel<boolean>({ required: true });
const props = defineProps<{ userId: string }>();

/* ============ EMITS ============ */

const emit = defineEmits<{ userUpdated: [] }>();

/* ========= LOCAL SCOPE ========= */

const { notify } = useQuasar();
const passwordAccess = usePasswordAccess();
let unchangedUserInfo: UserWithGroups | null = null;
const { username } = storeToRefs(useAuthStore());

/* ============= REFS ============ */

const loading = ref(false);
const userInfo = ref<UserWithGroups | null>(null);
const confirmingBlock = ref(false);
const confirmingUnblock = ref(false);
const confirmingReset = ref(false);
const groups = ref<QSelectOption<GroupMinimised>[]>([]);
const selectedGroups = ref<QSelectOption<GroupMinimised>[]>([]);
const initialGroupIds = ref<string[]>([]);
let confirmTimeout: ReturnType<typeof setTimeout> | undefined = undefined;

/* ============ HOOKS ============ */

/* =========== METHODS =========== */

async function loadUserInfo() {
  loading.value = true;
  userInfo.value = null;
  unchangedUserInfo = null;
  selectedGroups.value = [];
  initialGroupIds.value = [];

  try {
    const res = await UserService.getUser(props.userId);
    unchangedUserInfo = structuredClone(res.data);
    userInfo.value = res.data;

    initialGroupIds.value = userInfo.value.groups.map((group) => group.id);
    selectedGroups.value = groupsToOptions(userInfo.value.groups.filter((g) => !g.private));
  } catch (err) {
    handleGenericAxiosError(err);
  } finally {
    loading.value = false;
  }
}

function groupsToOptions(groups: GroupMinimised[]): QSelectOption<GroupMinimised>[] {
  const options: QSelectOption<GroupMinimised>[] = [];
  groups.forEach((group) => {
    const option: QSelectOption<GroupMinimised> = {
      value: group,
      label: group.name,
    };
    options.push(option);
  });
  return options;
}

async function loadGroups() {
  groups.value = [];
  loading.value = true;

  try {
    const res = await GroupService.getGroupsList();
    const filteredGroups = res.data.filter((group) => initialGroupIds.value.includes(group.id));
    groups.value = groupsToOptions(filteredGroups);
  } catch (err) {
    handleGenericAxiosError(err);
  } finally {
    loading.value = false;
  }
}

function beforeShow() {
  void loadUserInfo().then(() => loadGroups());
}

async function handleBlockClick() {
  if (!confirmingBlock.value) {
    confirmingBlock.value = true;

    confirmTimeout = setTimeout(() => {
      confirmingBlock.value = false;
    }, 3000);
    return;
  }

  //second click
  confirmingBlock.value = false;
  clearTimeout(confirmTimeout);

  loading.value = true;

  try {
    await UserService.blockUser(props.userId);
    if (userInfo.value !== null) {
      userInfo.value.active = false;
    }
    notify({ type: "positive", message: "User blocked successfully", position: NOTIFICATION_POSITION });
    emit("userUpdated");
  } catch (err) {
    handleGenericAxiosError(err);
  } finally {
    loading.value = false;
  }
}

async function handleUnblockClick() {
  if (!confirmingUnblock.value) {
    confirmingUnblock.value = true;

    confirmTimeout = setTimeout(() => {
      confirmingUnblock.value = false;
    }, 3000);
    return;
  }

  //second click
  confirmingUnblock.value = false;
  clearTimeout(confirmTimeout);

  loading.value = true;

  try {
    await UserService.unblockUser(props.userId);
    if (userInfo.value !== null) {
      userInfo.value.active = true;
    }
    notify({ type: "positive", message: "User unblocked successfully", position: NOTIFICATION_POSITION });
    emit("userUpdated");
  } catch (err) {
    handleGenericAxiosError(err);
  } finally {
    loading.value = false;
  }
}

async function handleResetClick() {
  if (!confirmingReset.value) {
    confirmingReset.value = true;

    confirmTimeout = setTimeout(() => {
      confirmingReset.value = false;
    }, 3000);
    return;
  }

  //second click
  confirmingReset.value = false;
  clearTimeout(confirmTimeout);

  // Check if user is verified
  if (!userInfo.value?.verified) {
    notify({
      type: "negative",
      message: "Cannot reset user: User is not verified",
      position: NOTIFICATION_POSITION,
    });
    return;
  }

  loading.value = true;

  try {
    await passwordAccess.executePasswordProtectedOperation(
      props.userId,
      async (authMaterial) => {
        const authData = await buildAuthData(authMaterial);
        await UserService.resetUser(props.userId, authData);
      },
      {
        allowCaching: false,
        title: "Reset User Account",
        subtitle: "Enter your password to reset this user's account",
      }
    );

    notify({
      type: "positive",
      message: "User has been reset and invitation email sent",
      position: NOTIFICATION_POSITION,
    });
    modelValue.value = false;
    emit("userUpdated");
  } catch (err) {
    handleGenericAxiosError(err);
  } finally {
    loading.value = false;
  }
}

async function submitPatch() {
  if (userInfo.value === null || unchangedUserInfo === null) {
    return;
  }

  const patchRequest: PatchUserRequest = {};
  if (userInfo.value.admin !== unchangedUserInfo.admin) {
    patchRequest.admin = userInfo.value.admin;
  }

  const currentGroupIds = selectedGroups.value.map((option) => option.value.id);
  const originalGroupIds = unchangedUserInfo.groups.map((group) => group.id);
  const groupIdsChanged = JSON.stringify(currentGroupIds) !== JSON.stringify(originalGroupIds);

  if (groupIdsChanged) {
    patchRequest.groups = currentGroupIds;
  }

  if (Object.keys(patchRequest).length === 0) {
    onSave();
    return;
  }

  loading.value = true;
  try {
    const res = await UserService.patchUser(props.userId, patchRequest);
    unchangedUserInfo = structuredClone(res.data);
    userInfo.value = res.data;
    onSave();
  } catch (err) {
    handleGenericAxiosError(err);
  } finally {
    loading.value = false;
  }
}

function onSave() {
  notify({ type: "positive", message: "User edited successfully", position: NOTIFICATION_POSITION });
  modelValue.value = false;
  emit("userUpdated");
}
</script>

<template>
  <q-dialog v-model="modelValue" :loading="loading" @before-show="beforeShow">
    <my-q-card>
      <q-card-section>
        <h6>
          Edit user <strong>{{ userInfo?.username }}</strong>
        </h6>
      </q-card-section>

      <q-card-section v-if="userInfo !== null" class="q-gutter-y-sm">
        <q-select
          v-model="selectedGroups"
          label="Groups"
          multiple
          :options="groups"
          use-chips
          filled
          bottom-slots
          popup-content-class="select-list-popup"
        />
        <q-toggle v-model="userInfo.admin" label="Is admin?" />
      </q-card-section>

      <q-card-actions class="q-pa-md">
        <my-q-btn
          v-show="userInfo?.username !== username && userInfo?.active"
          :disable="!userInfo?.active"
          :label="confirmingBlock ? 'Confirm Block' : 'Block User'"
          @click="handleBlockClick"
          :color="confirmingBlock ? 'warning' : 'negative'"
          :loading="loading"
        />

        <my-q-btn
          v-show="userInfo?.username !== username && !userInfo?.active"
          :label="confirmingUnblock ? 'Confirm Unblock' : 'Unblock User'"
          @click="handleUnblockClick"
          :color="confirmingUnblock ? 'warning' : 'positive'"
          :loading="loading"
        />

        <my-q-btn
          v-show="userInfo?.username !== username && userInfo?.verified"
          :label="confirmingReset ? 'Confirm Reset' : 'Reset User'"
          @click="handleResetClick"
          :color="confirmingReset ? 'warning' : 'negative'"
          :loading="loading"
        />

        <q-space />

        <my-q-btn v-close-popup flat label="Close" />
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
  width: 600px;
}
</style>
