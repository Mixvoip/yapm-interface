<script setup lang="ts">
import { AxiosError } from "axios";
import PasswordConfirmationDialog from "components/Auth/PasswordConfirmationDialog.vue";
import { useQuasar } from "quasar";
import { buildAuthData, decryptPrivateKey, usePasswordAccess } from "src/composables/usePasswordAccess";
import TimeBasedShareService from "src/services/TimeBasedShareService";
import type { TimeBasedShare } from "src/types/TimeBasedShare/TimeBasedShare";
import { encryptionService } from "src/utils/encryption";
import { NOTIFICATION_POSITION } from "src/utils/notification-defaults";
import type { AuthMaterial } from "stores/auth-store";
import { useAuthStore } from "stores/auth-store";
import { computed, onUnmounted, ref } from "vue";

/* ============ PROPS ============ */

const props = defineProps<{
  shareInfo: TimeBasedShare;
}>();

/* ========= LOCAL SCOPE ========= */

const { notify } = useQuasar();
const { userId } = useAuthStore();
const passwordAccess = usePasswordAccess();
const SENSITIVE_DATA_SECONDS = 10;

/* ============= REFS ============ */

const sensitiveData = ref<{ username: string | null; password: string } | null>(null);
const sensitiveDataRemaining = ref(0);
let sensitiveDataIntervalId: ReturnType<typeof setInterval> | null = null;

/* ============ HOOKS ============ */

const isCreator = computed(() => {
  return props.shareInfo.sharedBy.id === userId;
});

const isExpired = computed(() => {
  return new Date(props.shareInfo.expiresAt) < new Date();
});

const expiresIn = computed(() => {
  const diff = new Date(props.shareInfo.expiresAt).getTime() - Date.now();
  if (diff <= 0) return "Expired";
  const hours = Math.floor(diff / (1000 * 60 * 60));
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  if (hours > 0) return `${hours}h ${minutes}m remaining`;
  return `${minutes}m remaining`;
});

onUnmounted(() => {
  stopAutoHideTimer();
});

/* =========== METHODS =========== */

async function requestDecrypt() {
  await passwordAccess.executePasswordProtectedOperation(
    `time-based-share-${props.shareInfo.id}`,
    async (authMaterial: AuthMaterial) => {
      try {
        const authData = await buildAuthData(authMaterial);
        const res = await TimeBasedShareService.getSensitiveData(props.shareInfo.id, authData);
        const data = res.data;

        // Decrypt user's private key
        const userPrivateKey = await decryptPrivateKey(data.userKeys, authMaterial);

        // Decrypt password
        const decryptedPassword = await encryptionService.decryptDataEncryptedForUser(
          data.password.encryptedData,
          data.password.nonce,
          data.password.encryptionPublicKey,
          userPrivateKey
        );

        // Decrypt username if present
        let decryptedUsername: string | null = null;
        if (data.username) {
          decryptedUsername = await encryptionService.decryptDataEncryptedForUser(
            data.username.encryptedData,
            data.username.nonce,
            data.username.encryptionPublicKey,
            userPrivateKey
          );
        }

        sensitiveData.value = {
          username: decryptedUsername,
          password: decryptedPassword,
        };

        startAutoHideTimer();
      } catch (err) {
        if (err instanceof AxiosError && err.status === 404) {
          notify({
            type: "negative",
            message: "This share has expired or has been revoked.",
            position: NOTIFICATION_POSITION,
          });
          return;
        }
        if (err instanceof Error && !(err instanceof AxiosError)) {
          notify({
            type: "negative",
            message: err.message.includes("mismatch")
              ? "Authentication method not supported for this operation."
              : "Invalid credentials.",
            position: NOTIFICATION_POSITION,
          });
        }
        throw err;
      }
    },
    {
      title: "Decrypt Shared Password",
      subtitle: `Enter your master password to decrypt the shared password '${props.shareInfo.passwordTitle}'`,
      allowCaching: true,
    }
  );
}

function stopAutoHideTimer() {
  if (sensitiveDataIntervalId !== null) {
    clearInterval(sensitiveDataIntervalId);
    sensitiveDataIntervalId = null;
  }
}

function startAutoHideTimer() {
  stopAutoHideTimer();
  sensitiveDataRemaining.value = SENSITIVE_DATA_SECONDS;

  sensitiveDataIntervalId = setInterval(() => {
    sensitiveDataRemaining.value--;

    if (sensitiveDataRemaining.value <= 0) {
      hideSensitiveData();
      notify({
        type: "info",
        message: "Sensitive data automatically hidden for security",
        position: NOTIFICATION_POSITION,
      });
    }
  }, 1000);
}

function hideSensitiveData() {
  sensitiveData.value = null;
  stopAutoHideTimer();
}

async function copyToClipboard(text: string, label: string) {
  try {
    await navigator.clipboard.writeText(text);
    notify({
      type: "positive",
      message: `${label} copied to clipboard`,
      position: NOTIFICATION_POSITION,
    });
  } catch {
    notify({
      type: "negative",
      message: `Failed to copy ${label.toLowerCase()}`,
      position: NOTIFICATION_POSITION,
    });
  }
}
</script>

<template>
  <div class="q-gutter-y-md">
    <div>
      <div class="text-h6">Password</div>
      <div class="text-body1">{{ shareInfo.passwordTitle }}</div>
    </div>

    <div>
      <div class="text-h6">Shared by</div>
      <div class="text-body1">{{ shareInfo.sharedBy.username }}</div>
    </div>

    <div>
      <div class="text-h6">Shared with</div>
      <div class="text-body1">{{ shareInfo.sharedWith.username }}</div>
    </div>

    <div>
      <div class="text-h6">Expires</div>
      <div class="text-body1">
        {{ shareInfo.expiresAt }}
        <q-badge v-if="!isExpired" color="primary" class="q-ml-sm">
          {{ expiresIn }}
        </q-badge>
        <q-badge v-else color="negative" class="q-ml-sm">Expired</q-badge>
      </div>
    </div>

    <div v-if="shareInfo.accessedAt">
      <div class="text-h6">First accessed</div>
      <div class="text-body1">{{ shareInfo.accessedAt }}</div>
    </div>
  </div>

  <!-- Sensitive data section (recipient only, not expired) -->
  <div v-if="!isExpired && !isCreator" class="q-mt-md">
    <div class="row items-center q-mb-md">
      <div class="inline-block q-mr-sm">
        <div class="text-h6">Sensitive Data</div>
        <q-linear-progress
          v-if="sensitiveData"
          :value="sensitiveDataRemaining / SENSITIVE_DATA_SECONDS"
          color="primary"
          track-color="grey-3"
          rounded
          class="sensitive-data-timer"
        />
      </div>

      <q-btn v-if="!sensitiveData" dense flat round icon="visibility" @click="requestDecrypt">
        <q-tooltip>Decrypt and view</q-tooltip>
      </q-btn>
      <q-btn v-else dense flat round icon="visibility_off" @click="hideSensitiveData">
        <q-tooltip>Hide sensitive data</q-tooltip>
      </q-btn>
    </div>

    <div v-if="sensitiveData" class="q-gutter-y-md">
      <div v-if="sensitiveData.username">
        <div class="text-subtitle2 q-mb-xs">Username</div>
        <q-input :model-value="sensitiveData.username" readonly filled dense>
          <template #prepend>
            <q-btn flat round dense icon="content_copy" @click="copyToClipboard(sensitiveData.username!, 'Username')">
              <q-tooltip>Copy username</q-tooltip>
            </q-btn>
          </template>
        </q-input>
      </div>

      <div>
        <div class="text-subtitle2 q-mb-xs">Password</div>
        <q-input :model-value="sensitiveData.password" type="password" readonly filled dense>
          <template #prepend>
            <q-btn flat round dense icon="content_copy" @click="copyToClipboard(sensitiveData.password, 'Password')">
              <q-tooltip>Copy password</q-tooltip>
            </q-btn>
          </template>
        </q-input>
      </div>
    </div>
  </div>

  <div v-else-if="isExpired" class="q-mt-md">
    <q-banner class="bg-warning text-white" dense rounded>
      <template #avatar>
        <q-icon name="schedule" />
      </template>
      This share has expired and can no longer be accessed.
    </q-banner>
  </div>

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
  />
</template>

<style scoped lang="scss">
.sensitive-data-timer {
  height: 4px;
}
</style>
