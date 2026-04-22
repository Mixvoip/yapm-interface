<script setup lang="ts">
import { AxiosError } from "axios";
import { Notify } from "quasar";
import { useWebAuthn } from "src/composables/useWebAuthn";
import { handleGenericAxiosError } from "src/functions/handle-generic-axios-error";
import { requiredRule } from "src/functions/validation-rules/required-rule";
import { encryptionService } from "src/utils/encryption";
import { NOTIFICATION_POSITION } from "src/utils/notification-defaults";
import { isWebAuthnSupported } from "src/utils/webauthn";
import { useAuthStore } from "stores/auth-store";
import { ref } from "vue";
import { useRouter } from "vue-router";

/* ============ PROPS ============ */

/* ============ EMITS ============ */

/* ========= LOCAL SCOPE ========= */

const $router = useRouter();
const authStore = useAuthStore();

// Validation rules
const emailRule = (val: string) => /.+@.+\..+/.test(val) || "Must be a valid email";

/* ============= REFS ============ */

const passwordVisible = ref(false);
const loading = ref(false);
const passkeyLoading = ref(false);
const webAuthnSupported = ref(isWebAuthnSupported());

const form = ref<{ email: string; password: string }>({
  email: "",
  password: "",
});
const cachePassword = ref<boolean>(false);

const webAuthn = useWebAuthn();

/* ============ HOOKS ============ */

/* =========== METHODS =========== */

async function onSubmit() {
  loading.value = true;

  try {
    const res = await encryptionService.encryptCredentials(form.value.email, form.value.password);
    const encryptedLogin = { encryptedCredentials: res };
    await authStore.login(encryptedLogin);

    if (cachePassword.value) {
      await authStore.cachePassword(form.value.password, 10);
    }

    Notify.create({
      type: "positive",
      message: "Successfully logged in!",
      position: NOTIFICATION_POSITION,
    });

    void $router.push("/");
  } catch (err) {
    if (err instanceof AxiosError && err.status === 401) {
      const errorMessage = err.response?.data.message || "Invalid credentials.";

      Notify.create({
        type: "negative",
        message: errorMessage,
        position: NOTIFICATION_POSITION,
      });

      return;
    }

    handleGenericAxiosError(err);
  } finally {
    loading.value = false;
  }
}

async function onPasskeyLogin() {
  passkeyLoading.value = true;

  try {
    await webAuthn.loginWithDiscoverablePasskey();

    Notify.create({
      type: "positive",
      message: "Successfully logged in with passkey!",
      position: NOTIFICATION_POSITION,
    });

    void $router.push("/");
  } catch (err) {
    if (err instanceof AxiosError && err.status === 401) {
      Notify.create({
        type: "negative",
        message: err.response?.data.message || "Passkey login failed.",
        position: NOTIFICATION_POSITION,
      });
      return;
    }

    if (err instanceof DOMException && err.name === "NotAllowedError") {
      return;
    }

    if (err instanceof Error && !(err instanceof AxiosError)) {
      Notify.create({
        type: "negative",
        message: err.message,
        position: NOTIFICATION_POSITION,
      });
      return;
    }

    handleGenericAxiosError(err);
  } finally {
    passkeyLoading.value = false;
  }
}
</script>

<template>
  <my-q-card>
    <q-card-section class="row items-center justify-between q-pb-none">
      <h6>Login</h6>
      <q-img src="/yapm.png" alt="logo" width="48px" height="48px" no-spinner no-transition />
    </q-card-section>

    <q-card-section>
      <my-q-form autofocus @submit.prevent="onSubmit">
        <q-input
          v-model="form.email"
          class="full-width"
          type="email"
          label="Email"
          lazy-rules="ondemand"
          :rules="[requiredRule, emailRule]"
          filled
        />

        <q-input
          v-model="form.password"
          :type="passwordVisible ? 'text' : 'password'"
          class="full-width"
          label="Password"
          lazy-rules="ondemand"
          :rules="[requiredRule]"
          filled
        >
          <template #append>
            <q-icon
              :name="passwordVisible ? 'visibility_off' : 'visibility'"
              class="cursor-pointer"
              @click="passwordVisible = !passwordVisible"
            />
          </template>
        </q-input>

        <q-checkbox
          v-model="cachePassword"
          label="Save password for 10 minutes"
          :disable="loading"
          size="sm"
          class="text-caption q-mt-sm q-mb-md"
        />

        <my-q-btn type="submit" label="Login" color="primary" :loading="loading" class="full-width" />

        <template v-if="webAuthnSupported">
          <div class="row items-center q-my-md">
            <q-separator class="col" />
            <span class="q-mx-sm text-grey-6 text-caption">or</span>
            <q-separator class="col" />
          </div>

          <my-q-btn
            label="Login with Passkey"
            color="primary"
            outline
            class="full-width"
            :loading="passkeyLoading"
            :disable="loading"
            @click="onPasskeyLogin"
          />
        </template>
      </my-q-form>
    </q-card-section>
  </my-q-card>
</template>

<style scoped lang="scss">
.q-card {
  width: 400px;
}
</style>
