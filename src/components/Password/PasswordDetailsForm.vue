<script setup lang="ts">
import PasswordConfirmationDialog from "components/Auth/PasswordConfirmationDialog.vue";
import AutoSelect from "components/AutoSelect.vue";
import QuickCopyDropdown from "components/Password/QuickCopyDropdown.vue";
import TheMovePasswordDialog from "components/Password/TheMovePasswordDialog.vue";
import ThePatchSensitiveDataDialog from "components/Password/ThePatchSensitiveDataDialog.vue";
import TheTimeBasedShareDialog from "components/Password/TheTimeBasedShareDialog.vue";
import TotpDisplay from "components/Password/TotpDisplay.vue";
import PermissionsAccess from "components/Permissions/PermissionsAccess.vue";
import ThePatchPermissionsDialog from "components/ThePatchPermissionsDialog.vue";
import UrlInput from "components/UrlInput.vue";
import { useQuasar, type ValidationRule } from "quasar";
import { buildAuthData, usePasswordAccess } from "src/composables/usePasswordAccess";
import { PasswordField } from "src/enums/PasswordField";
import { handleGenericAxiosError } from "src/functions/handle-generic-axios-error";
import { requiredRule } from "src/functions/validation-rules/required-rule";
import PasswordService from "src/services/PasswordService";
import type { PatchPasswordRequest } from "src/types/Requests/Password/PatchPasswordRequest";
import type { GetPasswordResponse } from "src/types/Responses/Password/GetPasswordResponse";
import type { TotpConfig } from "src/types/Totp/TotpConfig";
import { NOTIFICATION_POSITION } from "src/utils/notification-defaults";
import type { AuthMaterial } from "stores/auth-store";
import { useVaultStore } from "stores/vault-store";
import { onUnmounted, ref, watchEffect } from "vue";
import { useRouter } from "vue-router";

/* ============ PROPS ============ */

const props = defineProps<{
  passwordInfo: GetPasswordResponse;
  vaultId: string;
  passwordId: string;
  hasWriteAccess: boolean;
}>();

/* ============ EMITS ============ */

const emit = defineEmits<{
  "password-updated": [passwordInfo: GetPasswordResponse];
  "sensitive-data-updated": [];
  "permissions-updated": [];
}>();

/* ========= LOCAL SCOPE ========= */

const { notify } = useQuasar();
const { getVault } = useVaultStore();
const passwordAccess = usePasswordAccess();
let unchangedPasswordInfo: GetPasswordResponse = JSON.parse(JSON.stringify(props.passwordInfo));
const $router = useRouter();

/* ============= REFS ============ */

const localPasswordInfo = ref<GetPasswordResponse>(JSON.parse(JSON.stringify(props.passwordInfo)));
const showEncryptedData = ref(false);
const editMode = ref(false);
const isSaving = ref(false);
const externalIdRules = ref<ValidationRule[]>([]);
const locationRules = ref<ValidationRule[]>([]);
const targetRules = ref<ValidationRule[]>([]);
const showPatchSensitiveDataDialog = ref(false);
const showPatchPermissionsDialog = ref(false);
const showMovePasswordDialog = ref(false);
const showTimeBasedShareDialog = ref(false);
const confirmDeletion = ref(false);
let confirmTimeout: ReturnType<typeof setTimeout> | undefined = undefined;
const loading = ref(false);

const sensitiveData = ref<{
  username: string | null;
  password: string;
} | null>(null);

// TOTP state
const showTotpData = ref(false);
const totpConfig = ref<TotpConfig | null>(null);

// Auto-hide countdown
const SENSITIVE_DATA_SECONDS = 10;
const sensitiveDataRemaining = ref(0);
let sensitiveDataIntervalId: ReturnType<typeof setInterval> | null = null;

/* ============ HOOKS ============ */

watchEffect(() => {
  // Update local state when props change
  localPasswordInfo.value = JSON.parse(JSON.stringify(props.passwordInfo));
  unchangedPasswordInfo = JSON.parse(JSON.stringify(props.passwordInfo));

  // Update validation rules based on vault requirements
  const vault = getVault(props.vaultId);

  externalIdRules.value = [];
  locationRules.value = [];
  targetRules.value = [];

  if (vault?.mandatoryPasswordFields !== null) {
    if (vault?.mandatoryPasswordFields.includes(PasswordField.ExternalId)) {
      externalIdRules.value = [requiredRule];
    }

    if (vault?.mandatoryPasswordFields.includes(PasswordField.Target)) {
      targetRules.value = [requiredRule];
    }

    if (vault?.mandatoryPasswordFields.includes(PasswordField.Location)) {
      locationRules.value = [requiredRule];
    }
  }
});

// Clean up interval on component unmount
onUnmounted(() => {
  stopAutoHideTimer();
});

/* =========== METHODS =========== */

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
  showEncryptedData.value = false;
  sensitiveData.value = null;
  stopAutoHideTimer();
}

function hideTotpData() {
  showTotpData.value = false;
  totpConfig.value = null;
}

async function onTotpToggle() {
  if (showTotpData.value) {
    hideTotpData();
    return;
  }

  await passwordAccess.accessTotpData(props.passwordId, {
    title: "View TOTP Code",
    subtitle: `Enter your password to view the TOTP code for ${localPasswordInfo.value.title}`,
    onSuccess: (data) => {
      totpConfig.value = data;
      showTotpData.value = true;
    },
    onError: (error) => {
      if (error.message !== "Password confirmation cancelled") {
        console.error("Failed to load TOTP data:", error);
      }
    },
  });
}

async function savePassword() {
  isSaving.value = true;
  const patchRequest: PatchPasswordRequest = {};

  if (localPasswordInfo.value.title !== unchangedPasswordInfo.title) {
    patchRequest.title = localPasswordInfo.value.title;
  }

  if (localPasswordInfo.value.description !== unchangedPasswordInfo.description) {
    patchRequest.description = localPasswordInfo.value.description;
  }

  if (localPasswordInfo.value.target !== unchangedPasswordInfo.target) {
    patchRequest.target = localPasswordInfo.value.target;
  }

  if (localPasswordInfo.value.location !== unchangedPasswordInfo.location) {
    patchRequest.location = localPasswordInfo.value.location;
  }

  if (localPasswordInfo.value.externalId !== unchangedPasswordInfo.externalId) {
    patchRequest.externalId = localPasswordInfo.value.externalId;
  }

  if (Object.keys(patchRequest).length === 0) {
    onSave();
    return;
  }

  try {
    const res = await PasswordService.patchPassword(props.passwordId, patchRequest);
    unchangedPasswordInfo = JSON.parse(JSON.stringify(res.data));
    localPasswordInfo.value = JSON.parse(JSON.stringify(res.data));

    emit("password-updated", res.data);
    onSave();
  } catch (err) {
    handleGenericAxiosError(err);
    onClose();
  } finally {
    isSaving.value = false;
    editMode.value = false;
  }
}

async function onVisibilityToggle() {
  if (showEncryptedData.value) {
    // Hide data and clear it from memory
    hideSensitiveData();
    return;
  }

  await passwordAccess.accessSensitiveData(props.passwordId, {
    title: "View Sensitive Data",
    subtitle: `Enter your password to decrypt and view the username and password for ${localPasswordInfo.value.title}`,
    onSuccess: (data) => {
      sensitiveData.value = data;
      showEncryptedData.value = true;
      // Start the auto-hide timer
      startAutoHideTimer();
    },
    onError: (error) => {
      if (error.message !== "Password confirmation cancelled") {
        console.error("Failed to load sensitive data:", error);
      }
    },
  });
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

function onSave() {
  notify({ type: "positive", message: "Password edited successfully", position: NOTIFICATION_POSITION });
  editMode.value = false;
  isSaving.value = false;
  window.dispatchEvent(new CustomEvent("vault:reload"));
}

function onClose() {
  editMode.value = false;
  localPasswordInfo.value = JSON.parse(JSON.stringify(unchangedPasswordInfo));
}

async function onPasswordMoved() {
  // Reload password data to reflect the new folder location
  try {
    const response = await PasswordService.getPassword(props.passwordId);
    localPasswordInfo.value = JSON.parse(JSON.stringify(response.data));
    unchangedPasswordInfo = JSON.parse(JSON.stringify(response.data));
    emit("password-updated", response.data);
  } catch (err) {
    handleGenericAxiosError(err);
  }
}

async function handleDeleteClick() {
  if (!confirmDeletion.value) {
    confirmDeletion.value = true;

    confirmTimeout = setTimeout(() => {
      confirmDeletion.value = false;
    }, 3000);
    return;
  }

  confirmDeletion.value = false;
  clearTimeout(confirmTimeout);

  loading.value = true;

  try {
    await passwordAccess.executePasswordProtectedOperation(`password-${props.passwordId}`, executeDeleteWithPassword, {
      title: "Delete Password",
      subtitle: `Enter your password to delete the password "${localPasswordInfo.value.title}"`,
      allowCaching: false,
      onSuccess: () => {
        notify({ type: "positive", message: "Password deleted successfully", position: NOTIFICATION_POSITION });
        window.dispatchEvent(new CustomEvent("vault:reload"));
        void $router.push(`/vault/${props.vaultId}`);
      },
      onError: (error) => {
        console.error("Failed to delete password:", error);
      },
    });
  } catch (err) {
    handleGenericAxiosError(err);
  } finally {
    loading.value = false;
  }
}

async function executeDeleteWithPassword(authMaterial: AuthMaterial) {
  const authData = await buildAuthData(authMaterial);
  await PasswordService.deletePassword(props.passwordId, authData);
}

function onUpdateDescription(value: string) {
  if (value === "<br>") {
    value = "";
  }

  localPasswordInfo.value.description = value;
}
</script>

<template>
  <my-q-form @submit.prevent="savePassword">
    <div class="q-mb-md row items-center q-gutter-sm">
      <q-input
        v-show="editMode"
        v-model="localPasswordInfo.title"
        lazy-rules="ondemand"
        :rules="[requiredRule]"
        :disable="isSaving"
        @keyup.esc="onClose"
        class="text-h2"
        maxlength="255"
      />
      <div v-show="!editMode" class="text-h2">
        {{ localPasswordInfo.title }}
      </div>

      <template v-if="hasWriteAccess">
        <template v-if="!editMode">
          <q-btn flat dense icon="edit" @click="editMode = true" />
          <q-btn
            flat
            dense
            icon="delete"
            :loading="loading"
            :disable="loading"
            :color="confirmDeletion ? 'warning' : 'negative'"
            @click="handleDeleteClick"
          >
            <q-tooltip :class="confirmDeletion ? 'bg-warning' : 'bg-negative'">
              <template v-if="confirmDeletion"> Click again to confirm deletion </template>
              <template v-else> Delete password </template>
            </q-tooltip>
          </q-btn>
          <q-btn flat dense icon="drive_file_move" @click="showMovePasswordDialog = true">
            <q-tooltip>Move password</q-tooltip>
          </q-btn>
          <q-btn flat dense icon="share" @click="showTimeBasedShareDialog = true">
            <q-tooltip>Share temporarily</q-tooltip>
          </q-btn>
        </template>

        <template v-else>
          <q-btn flat icon="check" type="submit" :loading="isSaving" />
          <q-btn flat icon="close" @click="onClose" />
        </template>
      </template>
    </div>

    <my-q-card flat class="relative-position">
      <q-card-section>
        <UrlInput
          v-show="editMode"
          v-model="localPasswordInfo.target"
          filled
          :disable="isSaving"
          lazy-rules="ondemand"
          :rules="targetRules"
          maxlength="255"
        />
        <div v-show="!editMode">
          <div class="text-h6">Target</div>
          <a
            v-if="localPasswordInfo.target != null && localPasswordInfo.target.length > 0"
            :href="localPasswordInfo.target"
            target="_blank"
          >
            {{ localPasswordInfo.target }}
          </a>
          <div v-else>-</div>
        </div>
      </q-card-section>

      <q-card-section>
        <q-input
          v-show="editMode"
          v-model="localPasswordInfo.externalId"
          label="External id"
          filled
          lazy-rules="ondemand"
          :rules="externalIdRules"
          :disable="isSaving"
          maxlength="255"
        />
        <div v-show="!editMode">
          <div class="text-h6">External id</div>
          <AutoSelect>{{ localPasswordInfo.externalId ?? "-" }}</AutoSelect>
        </div>
      </q-card-section>

      <q-card-section>
        <q-input
          v-show="editMode"
          v-model="localPasswordInfo.location"
          label="Location"
          filled
          lazy-rules="ondemand"
          :rules="locationRules"
          :disable="isSaving"
          maxlength="255"
        />
        <div v-show="!editMode">
          <div class="text-h6">Location</div>
          <div>{{ localPasswordInfo.location ?? "-" }}</div>
        </div>
      </q-card-section>

      <q-card-section>
        <q-editor
          v-if="hasWriteAccess && editMode"
          :model-value="localPasswordInfo.description ?? ''"
          placeholder="Add a description"
          :disable="isSaving"
          :toolbar="[
            [
              {
                label: $q.lang.editor.formatting,
                icon: $q.iconSet.editor.formatting,
                list: 'no-icons',
                options: ['p', 'h4', 'h5', 'h6', 'code'],
              },
            ],
            ['unordered', 'ordered'],
            ['bold', 'italic', 'strike', 'underline'],
            ['undo', 'redo'],
          ]"
          class="q-mb-lg"
          @update:model-value="onUpdateDescription"
        />
        <div v-show="!editMode" class="description-wrapper">
          <div class="row">
            <div class="description-header">Description</div>
          </div>
          <div
            v-if="localPasswordInfo.description"
            v-html="localPasswordInfo.description"
            class="description-content q-pa-sm"
          />
          <div v-else class="description-content q-pa-sm text-italic text-grey-6">No description</div>
        </div>
      </q-card-section>

      <q-card-section v-show="!editMode">
        <div class="row items-center">
          <div class="inline-block q-mr-sm">
            <div class="text-h6">Encrypted data</div>
            <q-linear-progress
              v-if="showEncryptedData"
              :value="sensitiveDataRemaining / SENSITIVE_DATA_SECONDS"
              color="primary"
              track-color="grey-3"
              rounded
              class="sensitive-data-timer"
            />
          </div>
          <q-btn
            dense
            flat
            round
            :icon="showEncryptedData ? 'visibility_off' : 'visibility'"
            :aria-label="showEncryptedData ? 'Hide Encrypted Data' : 'Show Encrypted Data'"
            :loading="passwordAccess.isLoadingSensitiveData.value"
            :disable="editMode"
            class="q-mr-sm"
            @click="onVisibilityToggle"
          >
            <q-tooltip>View sensitive data</q-tooltip>
          </q-btn>
          <q-btn
            v-if="localPasswordInfo.hasTotp === true"
            dense
            flat
            round
            :icon="showTotpData ? 'timer_off' : 'timer'"
            :aria-label="showTotpData ? 'Hide TOTP Code' : 'Show TOTP Code'"
            :loading="passwordAccess.isLoadingTotpData.value"
            :disable="editMode"
            class="q-mr-sm"
            @click="onTotpToggle"
          >
            <q-tooltip>{{ showTotpData ? "Hide TOTP code" : "View TOTP code" }}</q-tooltip>
          </q-btn>
          <q-btn flat dense round icon="edit" class="q-mr-sm" @click="showPatchSensitiveDataDialog = true">
            <q-tooltip>Edit sensitive data</q-tooltip>
          </q-btn>
          <QuickCopyDropdown
            :password-id="passwordId"
            :password-title="localPasswordInfo.title"
            :has-totp="localPasswordInfo.hasTotp === true"
            :totp-period="localPasswordInfo.totpPeriod"
          />
        </div>

        <div v-if="showEncryptedData && sensitiveData" class="q-mt-md q-gutter-y-md">
          <div v-if="sensitiveData.username">
            <div class="text-subtitle2 q-mb-xs">Username</div>
            <q-input :model-value="sensitiveData.username" readonly filled dense>
              <template v-slot:prepend>
                <q-btn
                  flat
                  round
                  dense
                  icon="content_copy"
                  @click="copyToClipboard(sensitiveData.username!, 'Username')"
                >
                  <q-tooltip>Copy username</q-tooltip>
                </q-btn>
              </template>
            </q-input>
          </div>

          <div v-if="sensitiveData.password">
            <div class="text-subtitle2 q-mb-xs">Password</div>
            <q-input :model-value="sensitiveData.password" type="password" readonly filled dense>
              <template v-slot:prepend>
                <q-btn
                  flat
                  round
                  dense
                  icon="content_copy"
                  @click="copyToClipboard(sensitiveData.password!, 'Password')"
                >
                  <q-tooltip>Copy password</q-tooltip>
                </q-btn>
              </template>
            </q-input>
          </div>
        </div>

        <TotpDisplay v-if="showTotpData && totpConfig" :totp-config="totpConfig" @close="hideTotpData" />
      </q-card-section>

      <template v-if="!editMode">
        <PermissionsAccess
          v-if="!getVault(props.vaultId)?.private"
          :groups="passwordInfo.groups"
          :users="passwordInfo.users"
          :editable="hasWriteAccess"
          edit-label="Edit permissions"
          class="q-ma-sm absolute-top-right"
          @edit-requested="showPatchPermissionsDialog = true"
        />
        <div class="text-grey-7 text-right absolute-bottom-right q-ma-sm">
          <span>
            {{ localPasswordInfo.createdBy }} created this entry
            <q-tooltip>{{ localPasswordInfo.createdAt }}</q-tooltip>
          </span>
        </div>
      </template>
    </my-q-card>
  </my-q-form>

  <ThePatchPermissionsDialog
    v-model="showPatchPermissionsDialog"
    entity-type="password"
    :entity-id="passwordId"
    :entity-title="passwordInfo.title"
    :initial-groups="passwordInfo.groups"
    :initial-users="passwordInfo.users"
    @permissions-updated="emit('permissions-updated')"
  />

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

  <ThePatchSensitiveDataDialog
    v-model="showPatchSensitiveDataDialog"
    :password-id="passwordId"
    :password-title="passwordInfo.title"
    :has-totp="localPasswordInfo.hasTotp"
    @sensitive-data-updated="emit('sensitive-data-updated')"
  />

  <TheMovePasswordDialog
    v-model="showMovePasswordDialog"
    :password-id="passwordId"
    :password-title="passwordInfo.title"
    :vault-id="vaultId"
    :folder-id="passwordInfo.folder?.id"
    @moved="onPasswordMoved"
  />

  <TheTimeBasedShareDialog
    v-model="showTimeBasedShareDialog"
    :password-id="passwordId"
    :password-title="passwordInfo.title"
  />
</template>

<style scoped lang="scss">
.sensitive-data-timer {
  height: 4px;
}
</style>
