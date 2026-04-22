<script setup lang="ts">
import PasswordConfirmationDialog from "components/Auth/PasswordConfirmationDialog.vue";
import { usePasswordAccess } from "src/composables/usePasswordAccess";
import { useTotpTimer } from "src/composables/useTotpTimer";
import { TotpPeriod } from "src/types/Totp/TotpPeriod";
import { computed, watch } from "vue";

/* ============ PROPS ============ */
const props = defineProps<{
  passwordId: string;
  passwordTitle: string;
  hasTotp?: boolean;
  totpPeriod?: TotpPeriod | null;
}>();

/* ============ LOCAL SCOPE ============ */

const passwordAccess = usePasswordAccess();
const loading = computed(() => passwordAccess.isLoadingSensitiveData.value && !passwordAccess.isDialogOpen.value);

const totpPeriodSeconds = computed(() => props.totpPeriod ?? TotpPeriod.Thirty);
const timer = useTotpTimer(() => totpPeriodSeconds.value);

/* ============ HOOKS ============ */

watch(
  () => props.hasTotp,
  (value) => {
    if (value) {
      timer.start();
    } else {
      timer.stop();
    }
  },
  { immediate: true }
);

/* =========== METHODS =========== */
async function quickCopyPassword() {
  await passwordAccess.copyPasswordToClipboard(props.passwordId, {
    title: "Copy password",
    subtitle: `Enter your password to copy the password for ${props.passwordTitle}`,
  });
}

async function quickCopyUsername() {
  await passwordAccess.copyUsernameToClipboard(props.passwordId, {
    title: "Copy username",
    subtitle: `Enter your password to copy the username for ${props.passwordTitle}`,
  });
}

async function quickCopyTotp() {
  await passwordAccess.copyTotpToClipboard(props.passwordId, {
    title: "Copy TOTP code",
    subtitle: `Enter your password to copy the TOTP code for ${props.passwordTitle}`,
  });
}
</script>

<template>
  <q-btn-group flat>
    <q-btn dense icon="content_copy" color="primary" :loading="loading" disable class="cursor-default" />
    <my-q-btn label="Password" color="primary" @click="quickCopyPassword" />
    <q-separator vertical />
    <my-q-btn label="Username" color="primary" @click="quickCopyUsername" />
    <template v-if="hasTotp">
      <q-separator vertical />
      <div class="totp-btn-wrapper relative-position">
        <my-q-btn label="TOTP" color="primary" class="totp-btn full-width" @click="quickCopyTotp" />
        <q-linear-progress
          :value="timer.progress.value"
          color="primary"
          track-color="dark"
          :instant-feedback="totpPeriodSeconds === timer.remaining.value"
          class="totp-progress absolute-bottom z-marginals"
        />
      </div>
    </template>
  </q-btn-group>
  <PasswordConfirmationDialog
    v-model="passwordAccess.isDialogOpen.value"
    :is-loading="passwordAccess.isLoading.value"
    :title="passwordAccess.dialogTitle.value"
    :subtitle="passwordAccess.dialogSubtitle.value"
    :allow-caching="passwordAccess.dialogAllowCaching.value"
    :show-passkey-option="passwordAccess.showPasskeyOption.value"
    :passkey-loading="passwordAccess.passkeyLoading.value"
    @password-entered="passwordAccess.handlePasswordEntered"
    @passkey-requested="passwordAccess.handlePasskeyRequested"
  />
</template>

<style scoped lang="scss">
[disabled].cursor-default,
[disabled].cursor-default * {
  cursor: default !important;
}

.totp-btn-wrapper {
  display: flex;
  flex-direction: column;
}

.totp-btn {
  border-radius: 0;
}

.totp-progress {
  height: 5px;
}
</style>
