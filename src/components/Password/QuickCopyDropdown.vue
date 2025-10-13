<script setup lang="ts">
import PasswordConfirmationDialog from "components/Auth/PasswordConfirmationDialog.vue";
import { usePasswordAccess } from "src/composables/usePasswordAccess";
import { computed } from "vue";

/* ============ PROPS ============ */
const props = defineProps<{
  passwordId: string;
  passwordTitle: string;
}>();

/* ============ LOCAL SCOPE ============ */

const passwordAccess = usePasswordAccess();
const loading = computed(() => passwordAccess.isLoadingSensitiveData.value && !passwordAccess.isDialogOpen.value);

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
</script>

<template>
  <q-btn-group flat>
    <q-btn dense icon="content_copy" color="primary" :loading="loading" disable class="cursor-default" />
    <my-q-btn label="Password" color="primary" @click="quickCopyPassword" />
    <q-separator vertical />
    <my-q-btn label="Username" color="primary" @click="quickCopyUsername" />
  </q-btn-group>
  <PasswordConfirmationDialog
    v-model="passwordAccess.isDialogOpen.value"
    :is-loading="passwordAccess.isLoading.value"
    :title="passwordAccess.dialogTitle.value"
    :subtitle="passwordAccess.dialogSubtitle.value"
    @password-entered="passwordAccess.handlePasswordEntered"
  />
</template>

<style scoped lang="scss">
[disabled].cursor-default,
[disabled].cursor-default * {
  cursor: default !important;
}
</style>
