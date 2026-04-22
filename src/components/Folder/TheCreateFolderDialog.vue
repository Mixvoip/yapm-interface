<script setup lang="ts">
import IconPicker from "components/IconPicker.vue";
import PermissionSelect from "components/PermissionSelect.vue";
import { useQuasar, type ValidationRule } from "quasar";
import { FolderField } from "src/enums/FolderField";
import { handleGenericAxiosError } from "src/functions/handle-generic-axios-error";
import { max128CharsRule } from "src/functions/validation-rules/max-128-chars-rule";
import { requiredRule } from "src/functions/validation-rules/required-rule";
import FolderService from "src/services/FolderService";
import type { FolderWithGroups } from "src/types/Folder/FolderWithGroups";
import type { CreateFolderRequest } from "src/types/Requests/Folder/CreateFolderRequest";
import type { RequestCreateFolderGroupPermission } from "src/types/Requests/Folder/RequestCreateFolderGroupPermission";
import type { UserPermissionDto } from "src/types/Requests/User/UserPermissionDto";
import { NOTIFICATION_POSITION } from "src/utils/notification-defaults";
import { useVaultStore } from "stores/vault-store";
import { computed, ref } from "vue";

/* ============ PROPS ============ */

const modelValue = defineModel<boolean>({ required: true });
const { vaultId, folder } = defineProps<{
  vaultId: string;
  folder?: FolderWithGroups;
}>();

/* ============ EMITS ============ */

const emit = defineEmits<{ folderCreated: [id: string] }>();

/* ========= LOCAL SCOPE ========= */

const { notify } = useQuasar();
const { getVault } = useVaultStore();

const isPrivateVault = computed(() => getVault(vaultId)?.private ?? false);

/* ============= REFS ============ */

const form = ref<CreateFolderRequest>({
  name: "",
  externalId: null,
  vaultId: vaultId,
  iconName: "folder",
  description: null,
  groups: [],
  userPermissions: [],
});

const loading = ref(false);
const externalIdRules = ref<ValidationRule[]>([]);
const groups = ref<RequestCreateFolderGroupPermission[]>([]);
const userPermissions = ref<UserPermissionDto[]>([]);

/* =========== METHODS =========== */

async function submit() {
  loading.value = true;
  try {
    form.value.groups = groups.value;
    form.value.userPermissions = userPermissions.value.length > 0 ? userPermissions.value : undefined;
    const res = await FolderService.createFolder(form.value);
    const createdFolderId = res.data.id;
    notify({ type: "positive", message: "Folder created successfully", position: NOTIFICATION_POSITION });
    modelValue.value = false;
    emit("folderCreated", createdFolderId);
    window.dispatchEvent(new CustomEvent("vault:reload"));
  } catch (err) {
    handleGenericAxiosError(err);
  } finally {
    loading.value = false;
  }
}

function beforeShow() {
  const vault = getVault(vaultId);
  form.value.vaultId = vaultId;

  if (folder !== undefined) {
    form.value.parentFolderId = folder.id;

    if (vault !== undefined && !vault.private) {
      groups.value = folder.groups
        .filter((group) => !group.partial)
        .map((group) => ({
          groupId: group.id,
          canWrite: group.canWrite,
        }));

      // Inherit user permissions from folder
      userPermissions.value = (folder.users ?? [])
        .filter((user) => !user.partial)
        .map((user) => ({
          userId: user.id,
          canWrite: user.canWrite,
        }));
    }
  } else if (vault !== undefined && !vault.private) {
    groups.value = vault.groups
      .filter((group) => !group.partial)
      .map((group) => ({
        groupId: group.id,
        canWrite: group.canWrite,
      }));

    // Inherit user permissions from vault
    userPermissions.value = (vault.users ?? [])
      .filter((user) => !user.partial)
      .map((user) => ({
        userId: user.id,
        canWrite: user.canWrite,
      }));
  }

  externalIdRules.value = [];

  if (vault?.mandatoryFolderFields !== null && vault?.mandatoryFolderFields.includes(FolderField.ExternalId)) {
    externalIdRules.value = [requiredRule];
    // Prefill from parent folder if available
    if (folder?.externalId !== undefined && folder.externalId !== null) {
      form.value.externalId = folder.externalId;
    }
  }
}

function onHide() {
  form.value = {
    name: "",
    externalId: null,
    vaultId: vaultId,
    iconName: "folder",
    description: null,
    groups: [],
    userPermissions: [],
  };
  groups.value = [];
  userPermissions.value = [];
}
</script>

<template>
  <q-dialog v-model="modelValue" @before-show="beforeShow" @hide="onHide">
    <my-q-card :class="{ 'card--narrow': isPrivateVault }">
      <q-card-section>
        <h6>Create a new folder</h6>
      </q-card-section>
      <q-card-section>
        <my-q-form @submit.prevent="submit">
          <div class="row q-col-gutter-md">
            <!-- Left column: Basic fields and Description -->
            <div :class="isPrivateVault ? 'col-12' : 'col-12 col-md-6 left-column'">
              <div class="column q-gutter-sm">
                <q-input
                  v-model="form.name"
                  autofocus
                  label="Name"
                  type="text"
                  lazy-rules="ondemand"
                  :rules="[max128CharsRule, requiredRule]"
                  filled
                  maxlength="128"
                  counter
                  bottom-slots
                />

                <IconPicker v-model="form.iconName" />

                <q-input
                  v-model="form.externalId"
                  label="External ID"
                  type="text"
                  lazy-rules="ondemand"
                  :rules="externalIdRules"
                  filled
                  maxlength="255"
                  bottom-slots
                />

                <q-editor
                  :model-value="form.description ?? ''"
                  placeholder="Add a description"
                  @update:model-value="form.description = $event"
                />
              </div>
            </div>

            <!-- Right column: Permissions -->
            <div v-if="!isPrivateVault" class="col-12 col-md-6">
              <PermissionSelect
                v-model:groups="groups"
                v-model:users="userPermissions"
                entity-type="folder"
                :loading="loading"
                require-at-least-one-group-or-user
                require-at-least-one-write
              />
            </div>
          </div>

          <q-card-actions align="right">
            <my-q-btn v-close-popup flat label="Cancel" />
            <my-q-btn label="Create" type="submit" color="primary" :loading="loading" />
          </q-card-actions>
        </my-q-form>
      </q-card-section>
    </my-q-card>
  </q-dialog>
</template>

<style scoped lang="scss">
.q-card {
  width: 1000px;
  max-width: 95vw;

  &.card--narrow {
    width: 500px;
  }
}

.left-column {
  overflow: hidden;
}

:deep(.q-editor__content) {
  overflow-wrap: break-word;
  word-break: break-word;
  max-height: 10em;
  overflow-y: auto;
}
</style>
