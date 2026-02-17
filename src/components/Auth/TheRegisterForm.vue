<script setup lang="ts">
import { useQuasar } from "quasar";
import { handleGenericAxiosError } from "src/functions/handle-generic-axios-error";
import AuthService from "src/services/AuthService";
import { encryptionService } from "src/utils/encryption";
import { NOTIFICATION_POSITION } from "src/utils/notification-defaults";
import { computed, ref } from "vue";
import { useRouter } from "vue-router";

/* ============ PROPS ============ */

const { token } = defineProps<{ token: string }>();

/* ============ EMITS ============ */

/* ========= LOCAL SCOPE ========= */

const { notify } = useQuasar();
const $router = useRouter();

/* ============= REFS ============ */

const form = ref<{ password: string; confirmPassword: string }>({
  password: "",
  confirmPassword: "",
});

const loading = ref(false);
const passwordVisible = ref(false);
const confirmPasswordVisible = ref(false);

const isMinLength = computed(() => form.value.password.length >= 8);
const hasUpperCase = computed(() => /[A-Z]/.test(form.value.password));
const hasLowerCase = computed(() => /[a-z]/.test(form.value.password));
const hasNumber = computed(() => /\d/.test(form.value.password));
const hasSpecialChar = computed(() => /[^A-Za-z0-9]/.test(form.value.password));
const doesPasswordMatch = computed(() => form.value.password === form.value.confirmPassword);

/* ============ HOOKS ============ */

/* =========== METHODS =========== */

function validatePassword(val: string): true | string {
  if (val.length === 0) {
    return "Password is required";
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

async function submit() {
  loading.value = true;

  try {
    const res = await encryptionService.encryptForServer(form.value.password);
    await AuthService.register(token, { encryptedPassword: res });
    notify({ type: "positive", message: "Registered successfully", position: NOTIFICATION_POSITION });
    await $router.push("/login");
  } catch (err) {
    handleGenericAxiosError(err);
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <my-q-card>
    <q-card-section class="row items-center justify-between q-pb-none">
      <h6>Register</h6>
      <q-img src="/yapm.png" alt="logo" width="48px" height="48px" />
    </q-card-section>
    <q-card-section>
      <my-q-form autofocus @submit.prevent="submit">
        <q-input
          v-model="form.password"
          :type="passwordVisible ? 'text' : 'password'"
          label="Password"
          filled
          lazy-rules="ondemand"
          :rules="[validatePassword]"
        >
          <template #append>
            <q-icon
              :name="passwordVisible ? 'visibility_off' : 'visibility'"
              class="cursor-pointer"
              @click="passwordVisible = !passwordVisible"
            />
          </template>
        </q-input>

        <q-input
          v-model="form.confirmPassword"
          label="Confirm password"
          :type="confirmPasswordVisible ? 'text' : 'password'"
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
          </ul>
        </div>

        <q-banner class="bg-warning text-white q-mb-md" dense rounded>
          <template #avatar>
            <q-icon name="warning_amber" />
          </template>
          <strong>Important:</strong> If you lose your password, there is no recovery option. Your account will need to
          be reset and all contents of your private vault will permanently be lost.
        </q-banner>

        <my-q-btn label="Register" type="submit" color="primary" :loading="loading" class="full-width" />
      </my-q-form>
    </q-card-section>
  </my-q-card>
</template>

<style scoped lang="scss">
.q-card {
  width: 400px;
}

ul {
  list-style: none;
}
</style>
