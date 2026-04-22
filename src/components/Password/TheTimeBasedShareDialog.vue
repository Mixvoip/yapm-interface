<script setup lang="ts">
import type { AxiosError } from "axios";
import PasswordConfirmationDialog from "components/Auth/PasswordConfirmationDialog.vue";
import type { QSelectOption } from "quasar";
import { useQuasar } from "quasar";
import { buildAuthData, usePasswordAccess } from "src/composables/usePasswordAccess";
import { handleGenericAxiosError } from "src/functions/handle-generic-axios-error";
import TimeBasedShareService from "src/services/TimeBasedShareService";
import UserService from "src/services/UserService";
import type { UserMinimised } from "src/types/User/UserMinimised";
import { NOTIFICATION_POSITION } from "src/utils/notification-defaults";
import { useAuthStore } from "stores/auth-store";
import { ref } from "vue";

/* ============ PROPS ============ */

const modelValue = defineModel<boolean>({ required: true });
const props = defineProps<{
  passwordId: string;
  passwordTitle: string;
}>();

/* ========= LOCAL SCOPE ========= */

const $q = useQuasar();
const { userId } = useAuthStore();
const passwordAccess = usePasswordAccess();
const { executePasswordProtectedOperation } = passwordAccess;

type DurationOption = { label: string; value: "1h" | "2h" | "24h" };

const durationOptions: DurationOption[] = [
  { label: "1 hour", value: "1h" },
  { label: "2 hours", value: "2h" },
  { label: "24 hours", value: "24h" },
];

/* ============= REFS ============ */

const loading = ref(false);
const users = ref<QSelectOption<UserMinimised>[]>([]);
const selectedUser = ref<QSelectOption<UserMinimised> | null>(null);
const selectedDuration = ref<DurationOption>(durationOptions[0]!);
const shareUrl = ref<string | null>(null);

/* =========== METHODS =========== */

function beforeShow() {
  selectedUser.value = null;
  selectedDuration.value = durationOptions[0]!;
  users.value = [];
  shareUrl.value = null;
}

async function loadUsers(search = "") {
  try {
    const res = await UserService.getUsersList(search, true);
    users.value = res.data
      .filter((user) => user.id !== userId)
      .map((user) => ({
        label: user.username,
        value: user,
      }));
  } catch (err) {
    handleGenericAxiosError(err);
  }
}

function filterUsers(val: string, update: (fn: () => void) => void) {
  update(() => {
    void loadUsers(val);
  });
}

function handleShare() {
  if (!selectedUser.value) {
    $q.notify({
      type: "negative",
      message: "Please select a recipient",
      position: NOTIFICATION_POSITION,
    });
    return;
  }

  loading.value = true;

  void executePasswordProtectedOperation(
    `time-based-share-${props.passwordId}`,
    async (authMaterial) => {
      const authData = await buildAuthData(authMaterial);

      try {
        const res = await TimeBasedShareService.create({
          passwordId: props.passwordId,
          recipientId: selectedUser.value!.value.id,
          duration: selectedDuration.value.value,
          authData,
        });

        shareUrl.value = `${window.location.origin}/time-based-share/${res.data.id}`;
        await navigator.clipboard.writeText(shareUrl.value).catch(() => {});

        $q.notify({
          type: "positive",
          message: "Time-based share created — link copied to clipboard",
          position: NOTIFICATION_POSITION,
        });
      } catch (error) {
        const axiosError = error as AxiosError<{ message?: string }>;
        if (axiosError.response?.status === 409) {
          $q.notify({
            type: "warning",
            message: axiosError.response.data?.message ?? "A share already exists.",
            position: NOTIFICATION_POSITION,
          });
          return;
        }
        throw error;
      }
    },
    {
      title: "Share Password",
      subtitle: `Enter your password to share "${props.passwordTitle}" with ${selectedUser.value.label}`,
      allowCaching: false,
    }
  ).finally(() => {
    loading.value = false;
  });
}

async function copyShareUrl() {
  if (!shareUrl.value) return;

  try {
    await navigator.clipboard.writeText(shareUrl.value);
    $q.notify({
      type: "positive",
      message: "Share URL copied to clipboard",
      position: NOTIFICATION_POSITION,
    });
  } catch {
    $q.notify({
      type: "negative",
      message: "Failed to copy URL",
      position: NOTIFICATION_POSITION,
    });
  }
}
</script>

<template>
  <q-dialog v-model="modelValue" @before-show="beforeShow">
    <my-q-card>
      <q-card-section>
        <h6>
          Share <strong>{{ props.passwordTitle }}</strong> temporarily
        </h6>
      </q-card-section>

      <template v-if="!shareUrl">
        <q-card-section class="q-gutter-md">
          <q-select
            v-model="selectedUser"
            label="Select recipient"
            :options="users"
            option-value="value"
            option-label="label"
            use-input
            clearable
            input-debounce="300"
            @filter="filterUsers"
            filled
            popup-content-class="select-list-popup"
          >
            <template #option="scope">
              <q-item v-bind="scope.itemProps">
                <q-item-section>
                  <q-item-label>{{ scope.opt.label }}</q-item-label>
                  <q-item-label caption>{{ scope.opt.value.email }}</q-item-label>
                </q-item-section>
              </q-item>
            </template>
            <template #no-option>
              <q-item>
                <q-item-section class="text-grey"> No users found </q-item-section>
              </q-item>
            </template>
          </q-select>

          <q-select
            v-model="selectedDuration"
            label="Duration"
            :options="durationOptions"
            option-value="value"
            option-label="label"
            filled
            popup-content-class="select-list-popup"
          />

          <q-banner class="bg-info text-white" dense rounded>
            <template #avatar>
              <q-icon name="info" />
            </template>
            The recipient will be able to view this password for the selected duration. After that, the share will
            expire automatically.
          </q-banner>
        </q-card-section>

        <q-card-actions align="right" class="q-pa-md">
          <my-q-btn v-close-popup flat label="Cancel" :disable="loading" />
          <my-q-btn label="Share" color="primary" :loading="loading" :disable="!selectedUser" @click="handleShare" />
        </q-card-actions>
      </template>

      <template v-else>
        <q-card-section class="q-gutter-md">
          <q-banner class="bg-positive text-white" dense rounded>
            <template #avatar>
              <q-icon name="check_circle" />
            </template>
            Share created successfully! Copy the link below and send it to the recipient.
          </q-banner>

          <q-input :model-value="shareUrl" readonly filled dense>
            <template #append>
              <q-btn flat round dense icon="content_copy" @click="copyShareUrl()">
                <q-tooltip>Copy URL</q-tooltip>
              </q-btn>
            </template>
          </q-input>
        </q-card-section>

        <q-card-actions align="right" class="q-pa-md">
          <my-q-btn v-close-popup flat label="Close" />
        </q-card-actions>
      </template>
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
  max-width: 90vw;
}
</style>
