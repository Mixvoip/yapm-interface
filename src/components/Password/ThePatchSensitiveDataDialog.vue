<script setup lang="ts">
import PasswordConfirmationDialog from "components/Auth/PasswordConfirmationDialog.vue";
import TotpSecretKeyInput from "components/Password/TotpSecretKeyInput.vue";
import { Notify } from "quasar";
import { buildAuthData, usePasswordAccess } from "src/composables/usePasswordAccess";
import { requiredRule } from "src/functions/validation-rules/required-rule";
import PasswordService from "src/services/PasswordService";
import type { PatchSensitiveDataRequest } from "src/types/Requests/Password/PatchSensitiveDataRequest";
import { TotpAlgorithm } from "src/types/Totp/TotpAlgorithm";
import { TotpDigits } from "src/types/Totp/TotpDigits";
import { TotpPeriod } from "src/types/Totp/TotpPeriod";
import { encryptionService } from "src/utils/encryption";
import { NOTIFICATION_POSITION } from "src/utils/notification-defaults";
import type { AuthMaterial } from "stores/auth-store";
import { ref } from "vue";

/* ============ INTERFACES ============ */
export interface PatchSensitiveDataInput {
  passwordEnabled: boolean;
  passwordValue: string;
  usernameEnabled: boolean;
  usernameValue: string;
  totpSecretKeyEnabled: boolean;
  totpSecretKey: string;
  totpAlgorithm: TotpAlgorithm;
  totpPeriod: TotpPeriod;
  totpDigits: TotpDigits;
}

/* ============ PROPS ============ */
const modelValue = defineModel<boolean>({ required: true });
const props = defineProps<{
  passwordId: string;
  passwordTitle: string;
  hasTotp?: boolean;
}>();

/* ============ EMITS ============ */
const emit = defineEmits<{
  "sensitive-data-updated": [];
}>();

/* ========= LOCAL SCOPE ========= */
const passwordAccess = usePasswordAccess();

/* ============= REFS ============ */
const loading = ref(false);
const passwordVisible = ref(false);
const passwordInput = ref("");
const usernameInput = ref("");
const enablePasswordEdit = ref(false);
const enableUsernameEdit = ref(false);

// TOTP fields
const enableTotpSecretKeyEdit = ref(false);
const totpSecretKey = ref("");
const totpAlgorithm = ref<TotpAlgorithm>(TotpAlgorithm.Sha1);
const totpPeriod = ref<TotpPeriod>(TotpPeriod.Thirty);
const totpDigits = ref<TotpDigits>(TotpDigits.Six);

/* =========== METHODS =========== */
async function executePatchWithAuth(
  passwordId: string,
  patchData: PatchSensitiveDataInput,
  authMaterial: AuthMaterial
): Promise<void> {
  // Build auth data
  const authData = await buildAuthData(authMaterial);

  // Build the patch request
  const patchRequest: PatchSensitiveDataRequest = {
    authData,
  };

  // Add password if enabled
  if (patchData.passwordEnabled) {
    patchRequest.encryptedPassword = await encryptionService.encryptForServer(patchData.passwordValue);
  }

  // Add username if enabled (empty = clear)
  if (patchData.usernameEnabled) {
    if (patchData.usernameValue.trim() === "") {
      patchRequest.encryptedUsername = null;
    } else {
      patchRequest.encryptedUsername = await encryptionService.encryptForServer(patchData.usernameValue);
    }
  }

  // Handle TOTP secret key (empty = clear, like username)
  if (patchData.totpSecretKeyEnabled) {
    if (patchData.totpSecretKey.trim() === "") {
      // Clear TOTP entirely
      patchRequest.totp = null;
    } else {
      // Add/update TOTP with new secret key and metadata
      patchRequest.totp = {
        encryptedSecretKey: await encryptionService.encryptForServer(patchData.totpSecretKey.trim()),
        algorithm: patchData.totpAlgorithm,
        period: patchData.totpPeriod,
        digits: patchData.totpDigits,
      };
    }
  }

  // Execute the patch
  await PasswordService.patchSensitiveData(passwordId, patchRequest);
}

function resetForm() {
  passwordInput.value = "";
  usernameInput.value = "";
  enablePasswordEdit.value = false;
  enableUsernameEdit.value = false;
  passwordVisible.value = false;

  // Reset TOTP fields
  enableTotpSecretKeyEdit.value = false;
  totpSecretKey.value = "";
  totpAlgorithm.value = TotpAlgorithm.Sha1;
  totpPeriod.value = TotpPeriod.Thirty;
  totpDigits.value = TotpDigits.Six;
}

async function handleSave() {
  const patchData: PatchSensitiveDataInput = {
    passwordEnabled: enablePasswordEdit.value,
    passwordValue: passwordInput.value,
    usernameEnabled: enableUsernameEdit.value,
    usernameValue: usernameInput.value,
    totpSecretKeyEnabled: enableTotpSecretKeyEdit.value,
    totpSecretKey: totpSecretKey.value,
    totpAlgorithm: totpAlgorithm.value,
    totpPeriod: totpPeriod.value,
    totpDigits: totpDigits.value,
  };

  // Validate patch data first - need at least one change
  if (!patchData.passwordEnabled && !patchData.usernameEnabled && !patchData.totpSecretKeyEnabled) {
    modelValue.value = false;
    return;
  }

  loading.value = true;

  try {
    // Create custom handler for this specific patch operation
    const patchHandler = async (authMaterial: AuthMaterial) => {
      await executePatchWithAuth(props.passwordId, patchData, authMaterial);
    };

    await passwordAccess.executePasswordProtectedOperation(props.passwordId, patchHandler, {
      title: "Update Sensitive Data",
      subtitle: `Enter your password to encrypt and update the sensitive data for ${props.passwordTitle}`,
      onSuccess: () => {
        Notify.create({
          type: "positive",
          message: "Sensitive data updated successfully",
          position: NOTIFICATION_POSITION,
        });
        modelValue.value = false;
        emit("sensitive-data-updated");
        // Trigger vault reload
        window.dispatchEvent(new CustomEvent("vault:reload"));
      },
      onError: (error) => {
        console.error("Failed to update sensitive data:", error);
      },
    });
  } catch (error) {
    // Error handling is done in the composable
    console.error("Failed to update sensitive data:", error);
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <q-dialog v-model="modelValue" @before-hide="resetForm">
    <my-q-card>
      <q-card-section>
        <h6>
          Edit sensitive data <strong>{{ props.passwordTitle }}</strong>
        </h6>
      </q-card-section>
      <q-card-section>
        <my-q-form class="q-gutter-y-sm" @submit.prevent="handleSave">
          <q-input
            v-model="usernameInput"
            type="text"
            label="Username"
            filled
            :disable="!enableUsernameEdit"
            hint="Leave empty to clear username"
            class="toggleable-input"
          >
            <template #prepend>
              <q-checkbox v-model="enableUsernameEdit" />
            </template>
          </q-input>

          <q-input
            v-model="passwordInput"
            :type="passwordVisible ? 'text' : 'password'"
            label="Password"
            lazy-rules="ondemand"
            :rules="enablePasswordEdit ? [requiredRule] : []"
            filled
            :disable="!enablePasswordEdit"
            bottom-slots
            class="toggleable-input"
          >
            <template #prepend>
              <q-checkbox v-model="enablePasswordEdit" />
            </template>
            <template #append>
              <q-icon
                :name="passwordVisible ? 'visibility_off' : 'visibility'"
                class="cursor-pointer"
                @click="passwordVisible = !passwordVisible"
              />
            </template>
          </q-input>

          <!-- TOTP Secret Key Section -->
          <TotpSecretKeyInput
            v-model:secret-key="totpSecretKey"
            v-model:algorithm="totpAlgorithm"
            v-model:period="totpPeriod"
            v-model:digits="totpDigits"
            :disable="!enableTotpSecretKeyEdit"
            :hint="
              props.hasTotp
                ? 'Leave empty to remove TOTP, or enter a new secret to replace it'
                : 'Enter the Base32 secret key to add TOTP'
            "
            class="toggleable-input"
          >
            <template #prepend>
              <q-checkbox v-model="enableTotpSecretKeyEdit" />
            </template>
          </TotpSecretKeyInput>

          <q-card-actions align="right" class="q-pa-md">
            <my-q-btn v-close-popup flat label="Close" :disable="loading" />
            <my-q-btn label="Save" type="submit" color="primary" :loading="loading" />
          </q-card-actions>
        </my-q-form>
      </q-card-section>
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
  width: 450px;
}

:deep(.toggleable-input.q-field--disabled) {
  .q-field__prepend {
    pointer-events: auto;
    opacity: 1 !important;
  }
}
</style>
