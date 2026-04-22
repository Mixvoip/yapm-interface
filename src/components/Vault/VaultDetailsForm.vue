<script setup lang="ts">
import PasswordConfirmationDialog from "components/Auth/PasswordConfirmationDialog.vue";
import PatchIconDialog from "components/PatchIconDialog.vue";
import PermissionsAccess from "components/Permissions/PermissionsAccess.vue";
import ThePatchPermissionsDialog from "components/ThePatchPermissionsDialog.vue";
import { folderFieldOptions, passwordFieldOptions } from "components/Vault/mandatory-field-options";
import { storeToRefs } from "pinia";
import { useQuasar } from "quasar";
import { buildAuthData, usePasswordAccess } from "src/composables/usePasswordAccess";
import { handleGenericAxiosError } from "src/functions/handle-generic-axios-error";
import { max128CharsRule } from "src/functions/validation-rules/max-128-chars-rule";
import { requiredRule } from "src/functions/validation-rules/required-rule";
import VaultService from "src/services/VaultService";
import type { PatchVaultRequest } from "src/types/Requests/Vault/PatchVaultRequest";
import type { GetVaultResponse } from "src/types/Responses/Vault/GetVaultResponse";
import type { PatchVaultResponse } from "src/types/Responses/Vault/PatchVaultResponse";
import { NOTIFICATION_POSITION } from "src/utils/notification-defaults";
import type { AuthMaterial } from "stores/auth-store";
import { useAuthStore } from "stores/auth-store";
import { ref, watchEffect } from "vue";
import { useRouter } from "vue-router";

/* ============ PROPS ============ */

const props = defineProps<{
  vaultInfo: GetVaultResponse;
  hasWriteAccess: boolean;
}>();

/* ============ EMITS ============ */

const emit = defineEmits<{
  "vault-updated": [vault: GetVaultResponse];
  "permissions-updated": [];
  "icon-updated": [];
}>();

/* ========= LOCAL SCOPE ========= */

const { notify } = useQuasar();
let unchangedVaultInfo: GetVaultResponse = JSON.parse(JSON.stringify(props.vaultInfo));
const passwordAccess = usePasswordAccess();
const $router = useRouter();
const { isAdmin } = storeToRefs(useAuthStore());

/* ============= REFS ============ */

const localVaultInfo = ref<GetVaultResponse>(JSON.parse(JSON.stringify(props.vaultInfo)));
const editMode = ref(false);
const isSaving = ref(false);
const showPatchPermissionsDialog = ref(false);
const showPatchIconDialog = ref(false);
const confirmDeletion = ref(false);
let confirmTimeout: ReturnType<typeof setTimeout> | undefined = undefined;
const loading = ref(false);

/* ============ HOOKS ============ */

watchEffect(() => {
  localVaultInfo.value = JSON.parse(JSON.stringify(props.vaultInfo));
  unchangedVaultInfo = JSON.parse(JSON.stringify(props.vaultInfo));
});

/* =========== METHODS =========== */

async function saveVault() {
  isSaving.value = true;
  const patchRequest: PatchVaultRequest = {};

  if (localVaultInfo.value.name !== unchangedVaultInfo.name) {
    patchRequest.name = localVaultInfo.value.name;
  }

  if (!arraysEqual(localVaultInfo.value.mandatoryFolderFields, unchangedVaultInfo.mandatoryFolderFields)) {
    patchRequest.mandatoryFolderFields = localVaultInfo.value.mandatoryFolderFields;
  }

  if (!arraysEqual(localVaultInfo.value.mandatoryPasswordFields, unchangedVaultInfo.mandatoryPasswordFields)) {
    patchRequest.mandatoryPasswordFields = localVaultInfo.value.mandatoryPasswordFields;
  }

  if (localVaultInfo.value.description !== unchangedVaultInfo.description) {
    patchRequest.description = localVaultInfo.value.description;
  }

  if (localVaultInfo.value.allowPasswordsAtRoot !== unchangedVaultInfo.allowPasswordsAtRoot) {
    patchRequest.allowPasswordsAtRoot = localVaultInfo.value.allowPasswordsAtRoot;
  }

  if (Object.keys(patchRequest).length === 0) {
    onSave();
    return;
  }

  try {
    const res = await VaultService.patchVault(props.vaultInfo.id, patchRequest);
    unchangedVaultInfo = JSON.parse(JSON.stringify(res.data));
    localVaultInfo.value = JSON.parse(JSON.stringify(res.data));

    emit("vault-updated", res.data);
    onSave();
  } catch (err) {
    handleGenericAxiosError(err);
    onClose();
  } finally {
    isSaving.value = false;
    editMode.value = false;
  }
}

function arraysEqual(a: string[] | null, b: string[] | null): boolean {
  if (a === null && b === null) {
    return true;
  }
  if (a === null || b === null) {
    return false;
  }
  if (a.length !== b.length) {
    return false;
  }

  const sortedA = [...a].sort();
  const sortedB = [...b].sort();

  for (let i = 0; i < sortedA.length; i++) {
    if (sortedA[i] !== sortedB[i]) {
      return false;
    }
  }
  return true;
}

function onSave() {
  notify({ type: "positive", message: "Vault edited successfully", position: NOTIFICATION_POSITION });
  editMode.value = false;
  isSaving.value = false;
  window.dispatchEvent(new CustomEvent("vault:reload"));
}

function onClose() {
  editMode.value = false;
  localVaultInfo.value = JSON.parse(JSON.stringify(unchangedVaultInfo));
}

function onIconUpdated(vault: PatchVaultResponse) {
  localVaultInfo.value = vault;
  unchangedVaultInfo = JSON.parse(JSON.stringify(vault));
  emit("icon-updated");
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
    await passwordAccess.executePasswordProtectedOperation(`vault-${props.vaultInfo.id}`, executeDeleteWithPassword, {
      title: "Delete vault",
      subtitle: `Enter your password to delete vault "${props.vaultInfo.name}"`,
      allowCaching: false,
      onSuccess: () => {
        notify({ type: "positive", message: "Vault deleted successfully", position: NOTIFICATION_POSITION });
        window.dispatchEvent(new CustomEvent("vault:reload"));
        void $router.push("/");
      },
      onError: (error) => {
        console.error("Failed to delete vault:", error);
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
  await VaultService.deleteVault(props.vaultInfo.id, authData);
}

function onUpdateDescription(value: string) {
  if (value === "<br>") {
    value = "";
  }

  localVaultInfo.value.description = value;
}
</script>

<template>
  <my-q-form @submit.prevent="saveVault" @keyup.esc="onClose">
    <div class="row q-mb-md items-center">
      <div class="row items-center q-gutter-x-sm">
        <q-icon :name="localVaultInfo.iconName" left class="text-h2 cursor-pointer" @click="showPatchIconDialog = true">
          <q-tooltip>Click to edit</q-tooltip>
        </q-icon>

        <q-input
          v-show="editMode"
          v-model="localVaultInfo.name"
          lazy-rules="ondemand"
          :rules="[max128CharsRule, requiredRule]"
          :disable="isSaving"
          class="text-h2"
          maxlength="128"
          counter
          @keyup.esc="onClose"
        />

        <div v-show="!editMode" class="text-h2">
          {{ localVaultInfo.name }}
        </div>

        <template v-if="hasWriteAccess">
          <template v-if="!editMode">
            <q-btn flat dense icon="edit" @click="editMode = true" />
            <q-btn
              v-if="!localVaultInfo.private && isAdmin"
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
                <template v-else> Delete vault </template>
              </q-tooltip>
            </q-btn>
          </template>
          <template v-else>
            <q-btn flat icon="check" type="submit" :loading="isSaving" />
            <q-btn flat icon="close" @click="onClose" />
          </template>
        </template>
      </div>
      <q-space />
      <slot v-if="!editMode" name="actions" />
    </div>

    <my-q-card flat class="relative-position">
      <q-card-section>
        <q-select
          v-if="editMode"
          v-model="localVaultInfo.mandatoryFolderFields"
          :options="folderFieldOptions"
          multiple
          emit-value
          map-options
          use-chips
          bottom-slots
          filled
          label="Mandatory folder fields"
        />
        <div v-else>
          <div class="text-h6">Mandatory folder fields</div>
          <q-chip
            v-for="field in localVaultInfo.mandatoryFolderFields"
            :key="field"
            outline
            color="primary"
            class="q-mr-sm"
          >
            {{ folderFieldOptions.find((option) => option.value === field)?.label || field }}
          </q-chip>
          <div v-if="localVaultInfo.mandatoryFolderFields === null">-</div>
        </div>
      </q-card-section>

      <q-card-section>
        <q-select
          v-if="editMode"
          v-model="localVaultInfo.mandatoryPasswordFields"
          :options="passwordFieldOptions"
          multiple
          emit-value
          map-options
          use-chips
          bottom-slots
          filled
          label="Mandatory password fields"
        />
        <div v-else>
          <div class="text-h6">Mandatory password fields</div>
          <q-chip
            v-for="field in localVaultInfo.mandatoryPasswordFields"
            :key="field"
            outline
            color="primary"
            class="q-mr-sm"
          >
            {{ passwordFieldOptions.find((option) => option.value === field)?.label || field }}
          </q-chip>
          <div v-if="localVaultInfo.mandatoryPasswordFields === null">-</div>
        </div>
      </q-card-section>

      <q-card-section>
        <q-editor
          v-if="hasWriteAccess && editMode"
          :model-value="localVaultInfo.description ?? ''"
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
            v-if="localVaultInfo.description"
            v-html="localVaultInfo.description"
            class="description-content q-pa-sm"
          />
          <div v-else class="description-content q-pa-sm text-italic text-grey-6">No description</div>
        </div>
      </q-card-section>

      <q-card-section>
        <q-toggle
          v-if="editMode"
          v-model="localVaultInfo.allowPasswordsAtRoot"
          label="Allow passwords at the root of the vault"
        />
        <div v-else-if="localVaultInfo.allowPasswordsAtRoot" class="row items-center">
          <q-icon name="check" left color="positive" size="sm" />
          Passwords are allowed at the root of the vault
        </div>
        <div v-else class="row items-center">
          <q-icon name="close" left color="negative" size="sm" />
          <span>Passwords are <strong>not</strong> allowed at the root of the vault</span>
        </div>
      </q-card-section>

      <template v-if="!editMode">
        <PermissionsAccess
          v-if="!localVaultInfo.private"
          :editable="hasWriteAccess"
          :groups="vaultInfo.groups"
          :users="vaultInfo.users"
          class="q-ma-sm absolute-top-right"
          @edit-requested="showPatchPermissionsDialog = true"
        />
        <div v-if="localVaultInfo.private" class="q-ma-sm absolute-top-right">
          <div class="row items-center text-grey-7">
            <q-icon name="info" size="sm" color="info" class="q-mr-xs" />
            <span>Contents of this vault will be unretrievable on password loss.</span>
          </div>
        </div>
        <div class="text-grey-7 text-right absolute-bottom-right q-ma-sm">
          <span>
            {{ localVaultInfo.createdBy }} created this entry
            <q-tooltip>{{ localVaultInfo.createdAt }}</q-tooltip>
          </span>
        </div>
      </template>
    </my-q-card>
  </my-q-form>

  <ThePatchPermissionsDialog
    v-model="showPatchPermissionsDialog"
    entity-type="vault"
    :entity-id="vaultInfo.id"
    :entity-title="vaultInfo.name"
    :initial-groups="vaultInfo.groups"
    :initial-users="vaultInfo.users"
    :show-cascade="true"
    @permissions-updated="emit('permissions-updated')"
  />

  <PatchIconDialog
    v-model="showPatchIconDialog"
    entity-type="vault"
    :entity-id="localVaultInfo.id"
    :icon-name="localVaultInfo.iconName"
    @vault-icon-updated="onIconUpdated"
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
</template>

<style scoped lang="scss"></style>
