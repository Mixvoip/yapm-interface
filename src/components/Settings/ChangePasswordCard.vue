<script setup lang="ts">
import { AxiosError } from "axios";
import { Notify } from "quasar";
import { handleGenericAxiosError } from "src/functions/handle-generic-axios-error";
import UserService from "src/services/UserService";
import { encryptionService } from "src/utils/encryption";
import { NOTIFICATION_POSITION } from "src/utils/notification-defaults";
import { useAuthStore } from "stores/auth-store";
import { computed, ref } from "vue";

/* ============ PROPS ============ */

/* ============ EMITS ============ */

/* ========= LOCAL SCOPE ========= */

const authStore = useAuthStore();

/* ============= REFS ============ */

const form = ref({
  currentPassword: "",
  newPassword: "",
  confirmPassword: "",
});

const loading = ref(false);
const currentPasswordVisible = ref(false);
const newPasswordVisible = ref(false);
const confirmPasswordVisible = ref(false);
const currentPasswordServerError = ref<string | null>(null);

const isMinLength = computed(() => form.value.newPassword.length >= 8);
const hasUpperCase = computed(() => /[A-Z]/.test(form.value.newPassword));
const hasLowerCase = computed(() => /[a-z]/.test(form.value.newPassword));
const hasNumber = computed(() => /\d/.test(form.value.newPassword));
const hasSpecialChar = computed(() => /[^A-Za-z0-9]/.test(form.value.newPassword));
const doesPasswordMatch = computed(() => form.value.newPassword === form.value.confirmPassword);
const isSameAsCurrentPassword = computed(
  () => form.value.newPassword.length > 0 && form.value.newPassword === form.value.currentPassword
);

/* ============ HOOKS ============ */

/* =========== METHODS =========== */

function clearServerError() {
  currentPasswordServerError.value = null;
}

function validateCurrentPassword(val: string): true | string {
  if (val.length === 0) {
    return "Current password is required";
  }

  return true;
}

function validateNewPassword(val: string): true | string {
  if (val.length === 0) {
    return "New password is required";
  }

  if (isSameAsCurrentPassword.value) {
    return "New password must be different from current password";
  }

  if (!isMinLength.value) {
    return "Password must be at least 8 characters";
  }

  if (!hasUpperCase.value) {
    return "Password must contain at least 1 uppercase letter";
  }

  if (!hasLowerCase.value) {
    return "Password must contain at least 1 lowercase letter";
  }

  if (!hasNumber.value) {
    return "Password must contain at least 1 number";
  }

  if (!hasSpecialChar.value) {
    return "Password must contain at least 1 special character";
  }

  return true;
}

function validatePasswordMatch(): true | string {
  if (!doesPasswordMatch.value) {
    return "Passwords don't match";
  }

  return true;
}

function resetForm() {
  form.value = {
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  };
  currentPasswordServerError.value = null;
}

async function submit() {
  loading.value = true;

  try {
    const encryptedCurrentPassword = await encryptionService.encryptForServer(form.value.currentPassword);
    const encryptedNewPassword = await encryptionService.encryptForServer(form.value.newPassword);

    await UserService.changePassword({
      authData: {
        encryptedPassword: encryptedCurrentPassword,
      },
      newEncryptedPassword: encryptedNewPassword,
    });

    Notify.create({
      type: "positive",
      message: "Password changed successfully",
      position: NOTIFICATION_POSITION,
    });

    authStore.clearPasswordCache();
    authStore.clearAuthMaterialCache();
    resetForm();
  } catch (err) {
    if (err instanceof AxiosError && err.response?.status === 401) {
      currentPasswordServerError.value = "Current password is incorrect";
    } else {
      handleGenericAxiosError(err);
    }
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <my-q-card flat>
    <q-card-section>
      <div class="text-h6 q-mb-sm">Change Password</div>
      <div class="text-caption text-grey-7">
        Change your master password. Your encrypted data will be re-encrypted with the new password.
      </div>
    </q-card-section>

    <q-card-section class="q-pt-none">
      <my-q-form @submit.prevent="submit">
        <q-input
          v-model="form.currentPassword"
          :type="currentPasswordVisible ? 'text' : 'password'"
          label="Current password"
          filled
          lazy-rules="ondemand"
          :rules="[validateCurrentPassword]"
          :error="currentPasswordServerError !== null"
          :error-message="currentPasswordServerError ?? undefined"
          @update:model-value="clearServerError"
        >
          <template #append>
            <q-icon
              :name="currentPasswordVisible ? 'visibility_off' : 'visibility'"
              class="cursor-pointer"
              @click="currentPasswordVisible = !currentPasswordVisible"
            />
          </template>
        </q-input>

        <q-input
          v-model="form.newPassword"
          :type="newPasswordVisible ? 'text' : 'password'"
          label="New password"
          filled
          lazy-rules="ondemand"
          :rules="[validateNewPassword]"
        >
          <template #append>
            <q-icon
              :name="newPasswordVisible ? 'visibility_off' : 'visibility'"
              class="cursor-pointer"
              @click="newPasswordVisible = !newPasswordVisible"
            />
          </template>
        </q-input>

        <q-input
          v-model="form.confirmPassword"
          :type="confirmPasswordVisible ? 'text' : 'password'"
          label="Confirm new password"
          filled
          lazy-rules="ondemand"
          :rules="[validatePasswordMatch]"
        >
          <template #append>
            <q-icon
              :name="confirmPasswordVisible ? 'visibility_off' : 'visibility'"
              class="cursor-pointer"
              @click="confirmPasswordVisible = !confirmPasswordVisible"
            />
          </template>
        </q-input>

        <div class="q-mt-sm q-mb-lg">
          <div>Password must contain at least:</div>
          <ul class="q-mt-xs q-pr-sm text-negative">
            <li :class="{ 'text-positive': isMinLength }">8 characters</li>
            <li :class="{ 'text-positive': hasUpperCase }">One uppercase letter</li>
            <li :class="{ 'text-positive': hasLowerCase }">One lowercase letter</li>
            <li :class="{ 'text-positive': hasNumber }">One number</li>
            <li :class="{ 'text-positive': hasSpecialChar }">One special character</li>
            <li :class="{ 'text-positive': !isSameAsCurrentPassword && form.newPassword.length > 0 }">
              Different from current password
            </li>
          </ul>
        </div>

        <q-banner class="bg-warning text-white q-mb-md" dense rounded>
          <template #avatar>
            <q-icon name="warning_amber" />
          </template>
          <strong>Important:</strong> If you lose your new password, there is no recovery option. Your account will need
          to be reset and all contents of your private vault will permanently be lost.
        </q-banner>

        <my-q-btn label="Change password" type="submit" color="primary" :loading="loading" class="full-width" />
      </my-q-form>
    </q-card-section>
  </my-q-card>
</template>

<style scoped lang="scss">
ul {
  list-style: none;
}
</style>
