<script setup lang="ts">
import PasswordConfirmationDialog from "components/Auth/PasswordConfirmationDialog.vue";
import InputToggle from "components/InputToggle.vue";
import { Notify } from "quasar";
import { usePasswordAccess } from "src/composables/usePasswordAccess";
import { requiredRule } from "src/functions/validation-rules/required-rule";
import PasswordService from "src/services/PasswordService";
import type { PatchSensitiveDataRequest } from "src/types/Requests/Password/PatchSensitiveDataRequest";
import { encryptionService } from "src/utils/encryption";
import { ref } from "vue";

/* ============ INTERFACES ============ */
export interface PatchSensitiveDataInput {
  passwordEnabled: boolean;
  passwordValue: string;
  usernameEnabled: boolean;
  usernameValue: string;
}

/* ============ PROPS ============ */
const modelValue = defineModel<boolean>({ required: true });
const props = defineProps<{
  passwordId: string;
  passwordTitle: string;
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

/* =========== METHODS =========== */
async function executePatchWithPassword(
  passwordId: string,
  patchData: PatchSensitiveDataInput,
  userPassword: string
): Promise<void> {
  // Encrypt user password
  const encryptedUserPassword = await encryptionService.encryptForServer(userPassword);

  // Build the patch request
  const patchRequest: PatchSensitiveDataRequest = {
    encryptedUserPassword: encryptedUserPassword,
  };

  // Add password if enabled
  if (patchData.passwordEnabled) {
    patchRequest.encryptedPassword = await encryptionService.encryptForServer(patchData.passwordValue);
  }

  // Add username if enabled
  if (patchData.usernameEnabled) {
    if (patchData.usernameValue.trim() === "") {
      patchRequest.encryptedUsername = null;
    } else {
      patchRequest.encryptedUsername = await encryptionService.encryptForServer(patchData.usernameValue);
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
}

async function handleSave() {
  const patchData: PatchSensitiveDataInput = {
    passwordEnabled: enablePasswordEdit.value,
    passwordValue: passwordInput.value,
    usernameEnabled: enableUsernameEdit.value,
    usernameValue: usernameInput.value,
  };

  // Validate patch data first
  if (!patchData.passwordEnabled && !patchData.usernameEnabled) {
    modelValue.value = false;
    return;
  }

  loading.value = true;

  try {
    // Create custom handler for this specific patch operation
    const patchHandler = async (userPassword: string) => {
      await executePatchWithPassword(props.passwordId, patchData, userPassword);
    };

    await passwordAccess.executePasswordProtectedOperation(props.passwordId, patchHandler, {
      title: "Update Sensitive Data",
      subtitle: `Enter your password to encrypt and update the sensitive data for ${props.passwordTitle}`,
      onSuccess: () => {
        Notify.create({
          type: "positive",
          message: "Sensitive data updated successfully",
          position: "top",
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
          <InputToggle v-model="enablePasswordEdit">
            <template #default="{ disabled }">
              <q-input
                v-model="passwordInput"
                :type="passwordVisible ? 'text' : 'password'"
                label="Password"
                lazy-rules="ondemand"
                :rules="enablePasswordEdit ? [requiredRule] : []"
                filled
                :disable="disabled"
              >
                <template #append>
                  <q-icon
                    :name="passwordVisible ? 'visibility_off' : 'visibility'"
                    class="cursor-pointer"
                    @click="passwordVisible = !passwordVisible"
                  />
                </template>
              </q-input>
            </template>
          </InputToggle>

          <InputToggle v-model="enableUsernameEdit">
            <template #default="{ disabled }">
              <q-input v-model="usernameInput" type="text" label="Username" filled :disable="disabled" />
            </template>
          </InputToggle>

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
    @password-entered="passwordAccess.handlePasswordEntered"
    @cancel-password-request="loading = false"
  />
</template>

<style scoped lang="scss">
.q-card {
  width: 400px;
}
</style>
