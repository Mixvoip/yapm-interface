<script setup lang="ts">
import PasswordConfirmationDialog from "components/Auth/PasswordConfirmationDialog.vue";
import AutoSelect from "components/AutoSelect.vue";
import PatchIconDialog from "components/PatchIconDialog.vue";
import PermissionsAccess from "components/Permissions/PermissionsAccess.vue";
import ThePatchPermissionsDialog from "components/ThePatchPermissionsDialog.vue";
import { useQuasar, type ValidationRule } from "quasar";
import { buildAuthData, usePasswordAccess } from "src/composables/usePasswordAccess";
import { FolderField } from "src/enums/FolderField";
import { handleGenericAxiosError } from "src/functions/handle-generic-axios-error";
import { max128CharsRule } from "src/functions/validation-rules/max-128-chars-rule";
import { requiredRule } from "src/functions/validation-rules/required-rule";
import FolderService from "src/services/FolderService";
import type { PatchFolderRequest } from "src/types/Requests/Folder/PatchFolderRequest";
import type { GetFolderResponse } from "src/types/Responses/Folder/GetFolderResponse";
import type { PatchFolderResponse } from "src/types/Responses/Folder/PatchFolderResponse";
import { NOTIFICATION_POSITION } from "src/utils/notification-defaults";
import type { AuthMaterial } from "stores/auth-store";
import { useVaultStore } from "stores/vault-store";
import { ref, watchEffect } from "vue";
import { useRouter } from "vue-router";

/* ============ PROPS ============ */

const props = defineProps<{
  folderInfo: GetFolderResponse;
  vaultId: string;
  folderId: string;
  hasWriteAccess: boolean;
}>();

/* ============ EMITS ============ */

const emit = defineEmits<{
  "folder-updated": [folderInfo: GetFolderResponse];
  "permissions-updated": [];
  "icon-updated": [];
}>();

/* ========= LOCAL SCOPE ========= */

const { notify } = useQuasar();
const { getVault } = useVaultStore();
let unchangedFolderInfo: GetFolderResponse = JSON.parse(JSON.stringify(props.folderInfo));
const passwordAccess = usePasswordAccess();
const $router = useRouter();

/* ============= REFS ============ */

const localFolderInfo = ref<GetFolderResponse>(JSON.parse(JSON.stringify(props.folderInfo)));
const editMode = ref(false);
const isSaving = ref(false);
const externalIdRules = ref<ValidationRule[]>([]);
const showPatchPermissionsDialog = ref(false);
const showPatchIconDialog = ref(false);
const confirmDeletion = ref(false);
let confirmTimeout: ReturnType<typeof setTimeout> | undefined = undefined;
const loading = ref(false);

/* ============ HOOKS ============ */

watchEffect(() => {
  // Update local state when props change
  localFolderInfo.value = JSON.parse(JSON.stringify(props.folderInfo));
  unchangedFolderInfo = JSON.parse(JSON.stringify(props.folderInfo));

  // Update external ID rules based on vault requirements
  const vault = getVault(props.vaultId);
  externalIdRules.value = [];

  if (vault?.mandatoryFolderFields !== null && vault?.mandatoryFolderFields.includes(FolderField.ExternalId)) {
    externalIdRules.value = [requiredRule];
  }
});

/* =========== METHODS =========== */

async function saveFolder() {
  isSaving.value = true;
  const patchRequest: PatchFolderRequest = {};

  if (localFolderInfo.value.name !== unchangedFolderInfo.name) {
    patchRequest.name = localFolderInfo.value.name;
  }

  if (localFolderInfo.value.externalId !== unchangedFolderInfo.externalId) {
    patchRequest.externalId = localFolderInfo.value.externalId;
  }

  if (localFolderInfo.value.description !== unchangedFolderInfo.description) {
    patchRequest.description = localFolderInfo.value.description;
  }

  if (Object.keys(patchRequest).length === 0) {
    onSave();
    return;
  }

  try {
    const res = await FolderService.patchFolder(props.folderId, patchRequest);
    unchangedFolderInfo = JSON.parse(JSON.stringify(res.data));
    localFolderInfo.value = JSON.parse(JSON.stringify(res.data));

    emit("folder-updated", res.data);
    onSave();
  } catch (err) {
    handleGenericAxiosError(err);
    onClose();
  } finally {
    isSaving.value = false;
    editMode.value = false;
  }
}

function onSave() {
  notify({ type: "positive", message: "Folder edited successfully", position: NOTIFICATION_POSITION });
  editMode.value = false;
  isSaving.value = false;
  window.dispatchEvent(new CustomEvent("vault:reload"));
}

function onClose() {
  editMode.value = false;
  localFolderInfo.value = JSON.parse(JSON.stringify(unchangedFolderInfo));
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
    await passwordAccess.executePasswordProtectedOperation(`folder-${props.folderId}`, executeDeleteWithPassword, {
      title: "Delete folder",
      subtitle: `Enter your password to delete folder "${props.folderInfo.name}"`,
      allowCaching: false,
      onSuccess: () => {
        notify({ type: "positive", message: "Folder deleted successfully", position: NOTIFICATION_POSITION });
        window.dispatchEvent(new CustomEvent("vault:reload"));
        void $router.push(`/vault/${props.vaultId}`);
      },
      onError: (error) => {
        console.error("Failed to delete folder:", error);
      },
    });
  } catch (err) {
    handleGenericAxiosError(err);
  } finally {
    loading.value = false;
  }
}

function onIconUpdated(folder: PatchFolderResponse) {
  localFolderInfo.value = folder;
  unchangedFolderInfo = JSON.parse(JSON.stringify(folder));
  emit("icon-updated");
}

async function executeDeleteWithPassword(authMaterial: AuthMaterial) {
  const authData = await buildAuthData(authMaterial);
  await FolderService.deleteFolder(props.folderId, authData);
}

function onUpdateDescription(value: string) {
  if (value === "<br>") {
    value = "";
  }

  localFolderInfo.value.description = value;
}
</script>

<template>
  <my-q-form @submit.prevent="saveFolder" @keyup.esc="onClose">
    <div class="row q-mb-md items-center">
      <div class="row items-center q-gutter-x-sm">
        <q-icon
          :name="localFolderInfo.iconName"
          left
          class="text-h2 cursor-pointer"
          @click="showPatchIconDialog = true"
        >
          <q-tooltip>Click to edit</q-tooltip>
        </q-icon>

        <q-input
          v-show="editMode"
          v-model="localFolderInfo.name"
          lazy-rules="ondemand"
          :rules="[max128CharsRule, requiredRule]"
          :disable="isSaving"
          @keyup.esc="onClose"
          class="text-h2"
          maxlength="128"
          counter
        />
        <div v-show="!editMode" class="text-h2">
          {{ localFolderInfo.name }}
        </div>

        <template v-if="hasWriteAccess">
          <template v-if="!editMode">
            <q-btn dense flat icon="edit" @click="editMode = true" />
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
                <template v-else> Delete folder </template>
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
      <slot name="actions" />
    </div>

    <my-q-card flat class="relative-position">
      <q-card-section>
        <q-input
          v-if="editMode"
          v-model="localFolderInfo.externalId"
          label="External id"
          filled
          lazy-rules="ondemand"
          :rules="externalIdRules"
          :disable="isSaving"
          maxlength="255"
        />
        <div v-show="!editMode">
          <div class="text-h6">External id</div>
          <AutoSelect>{{ localFolderInfo.externalId ?? "-" }}</AutoSelect>
        </div>
      </q-card-section>

      <q-card-section>
        <q-editor
          v-if="hasWriteAccess && editMode"
          :model-value="localFolderInfo.description ?? ''"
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
            v-if="localFolderInfo.description"
            v-html="localFolderInfo.description"
            class="description-content q-pa-sm"
          />
          <div v-else class="description-content q-pa-sm text-italic text-grey-6">No description</div>
        </div>
      </q-card-section>

      <template v-if="!editMode">
        <PermissionsAccess
          v-if="!getVault(props.vaultId)?.private"
          :groups="folderInfo.groups"
          :users="folderInfo.users"
          :editable="hasWriteAccess"
          edit-label="Edit Permissions"
          class="q-ma-sm absolute-top-right q-ma-sm"
          @edit-requested="showPatchPermissionsDialog = true"
        />
        <div class="text-grey-7 text-right absolute-bottom-right q-ma-sm">
          <span>
            {{ localFolderInfo.createdBy }} created this entry
            <q-tooltip>{{ localFolderInfo.createdAt }}</q-tooltip>
          </span>
        </div>
      </template>
    </my-q-card>
  </my-q-form>

  <ThePatchPermissionsDialog
    v-model="showPatchPermissionsDialog"
    entity-type="folder"
    :entity-id="folderId"
    :entity-title="folderInfo.name"
    :initial-groups="folderInfo.groups"
    :initial-users="folderInfo.users"
    :show-cascade="true"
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

  <PatchIconDialog
    v-model="showPatchIconDialog"
    entity-type="folder"
    :entity-id="localFolderInfo.id"
    :icon-name="localFolderInfo.iconName"
    @folder-icon-updated="onIconUpdated"
  />
</template>

<style scoped lang="scss"></style>
