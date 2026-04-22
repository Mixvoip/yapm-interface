<script setup lang="ts">
import type { AxiosError } from "axios";
import PasswordConfirmationDialog from "components/Auth/PasswordConfirmationDialog.vue";
import type { QSelectOption } from "quasar";
import { useQuasar } from "quasar";
import { buildAuthData, usePasswordAccess } from "src/composables/usePasswordAccess";
import { handleGenericAxiosError } from "src/functions/handle-generic-axios-error";
import FolderService from "src/services/FolderService";
import PasswordService from "src/services/PasswordService";
import type { FolderForSearch } from "src/types/Folder/FolderForSearch";
import type { SearchRequest } from "src/types/Requests/SearchRequest";
import type {
  VaultMinimisedWithGroupsAndMandatoryFields
} from "src/types/Vault/VaultMinimisedWithGroupsAndMandatoryFields";
import { NOTIFICATION_POSITION } from "src/utils/notification-defaults";
import { PermissionHandler } from "src/utils/permission-handler";
import { useAuthStore } from "stores/auth-store";
import { useVaultStore } from "stores/vault-store";
import { computed, ref, watch } from "vue";
import { useRouter } from "vue-router";

/* ============ PROPS ============ */

const modelValue = defineModel<boolean>({ required: true });
const props = defineProps<{
  passwordId: string;
  passwordTitle: string;
  vaultId: string;
  folderId?: string | null;
}>();

/* ============ EMITS ============ */

const emit = defineEmits<{
  moved: [];
}>();

/* ========= LOCAL SCOPE ========= */

const $q = useQuasar();
const $router = useRouter();
const { vaults, getVault } = useVaultStore();
const { groupIds, userId } = useAuthStore();
const passwordAccess = usePasswordAccess();
const { executePasswordProtectedOperation } = passwordAccess;

/* ============= REFS ============ */

const loading = ref(false);
const selectedVault = ref<QSelectOption<VaultMinimisedWithGroupsAndMandatoryFields> | null>(null);
const selectedFolder = ref<QSelectOption<FolderForSearch> | null>(null);
const folderSearchText = ref("");
const folderOptions = ref<QSelectOption<FolderForSearch>[]>([]);
const folderSearchLoading = ref(false);
const stayOnPassword = ref(true);

const vaultOptions = computed(() => {
  return vaults.map((vault: VaultMinimisedWithGroupsAndMandatoryFields) => ({
    label: vault.name,
    value: vault,
  }));
});

const canMoveToVaultRoot = computed(() => {
  if (!selectedVault.value) {
    return false;
  }

  const vault = selectedVault.value.value;

  // Check if vault allows passwords at root
  if (!vault.allowPasswordsAtRoot) {
    return false;
  }

  // Check if user has write access to the vault
  return PermissionHandler.checkWriteAccess(vault.groups, groupIds, vault.users, userId);
});

const validationError = computed(() => {
  if (!selectedVault.value) {
    return null;
  }

  // If no folder is selected, we need to move to vault root
  if (!selectedFolder.value) {
    const vault = selectedVault.value.value;

    if (!vault.allowPasswordsAtRoot) {
      return "This vault does not allow passwords at the root level. Please select a folder.";
    }

    if (!PermissionHandler.checkWriteAccess(vault.groups, groupIds, vault.users, userId)) {
      return "You do not have write access to the root of this vault. Please select a folder.";
    }
  }

  return null;
});

/* ============ HOOKS ============ */

watch(selectedVault, () => {
  // Reset folder selection when vault changes
  selectedFolder.value = null;
  folderSearchText.value = "";
  folderOptions.value = [];
});

/* =========== METHODS =========== */

function beforeShow() {
  const vault = getVault(props.vaultId);
  if (vault !== undefined) {
    selectedVault.value = { label: vault.name, value: vault };
  }
  selectedFolder.value = null;
  folderSearchText.value = "";
  folderOptions.value = [];
  stayOnPassword.value = true;
}

async function searchFolders(searchText: string, update: (fn: () => void) => void) {
  folderSearchText.value = searchText;

  if (!selectedVault.value || searchText.length < 2) {
    update(() => {
      folderOptions.value = [];
    });
    return;
  }

  folderSearchLoading.value = true;

  try {
    const searchRequest: SearchRequest = {
      search: searchText,
      vaultId: selectedVault.value.value.id,
      writeableOnly: true,
      limit: 20,
    };

    const { data } = await FolderService.searchFolders(searchRequest);

    update(() => {
      folderOptions.value = data.data.map((folder: FolderForSearch) => ({
        label: folder.name,
        value: folder,
      }));
    });
  } catch (error) {
    handleGenericAxiosError(error as AxiosError);
    update(() => {
      folderOptions.value = [];
    });
  } finally {
    folderSearchLoading.value = false;
  }
}

async function handleSave() {
  if (validationError.value) {
    $q.notify({
      type: "negative",
      message: validationError.value,
      position: NOTIFICATION_POSITION,
    });
    return;
  }

  if (!selectedVault.value) {
    $q.notify({
      type: "negative",
      message: "Please select a vault",
      position: NOTIFICATION_POSITION,
    });
    return;
  }

  loading.value = true;

  try {
    await executePasswordProtectedOperation(
      props.passwordId,
      async (authMaterial) => {
        const authData = await buildAuthData(authMaterial);
        await PasswordService.movePassword(props.passwordId, {
          authData,
          vaultId: selectedVault.value!.value.id,
          folderId: selectedFolder.value?.value.id ?? null,
        });
      },
      {
        title: "Move Password",
        subtitle: `Enter your password to move "${props.passwordTitle}"`,
        allowCaching: false,
        onSuccess: () => {
          const targetVaultId = selectedVault.value!.value.id;
          const isVaultChanged = targetVaultId !== props.vaultId;

          $q.notify({
            type: "positive",
            message: "Password moved successfully",
            position: NOTIFICATION_POSITION,
          });

          modelValue.value = false;
          emit("moved");

          if (stayOnPassword.value) {
            // If staying in same vault, reload the folder tree
            if (!isVaultChanged) {
              window.dispatchEvent(new CustomEvent("vault:reload"));
            }

            // Navigate to the password in its new location
            void $router.push(`/vault/${targetVaultId}/password/${props.passwordId}`);
          } else {
            // Navigate back to the old parent resource (folder or vault root)
            // and trigger reload to update the folder tree
            window.dispatchEvent(new CustomEvent("vault:reload"));

            if (props.folderId) {
              void $router.push(`/vault/${props.vaultId}/folder/${props.folderId}`);
            } else {
              void $router.push(`/vault/${props.vaultId}`);
            }
          }
        },
        onError: (error) => {
          handleGenericAxiosError(error as AxiosError);
        },
      }
    );
  } catch (error) {
    handleGenericAxiosError(error as AxiosError);
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <q-dialog v-model="modelValue" @before-show="beforeShow">
    <my-q-card>
      <q-card-section>
        <h6>
          Move password <strong>{{ props.passwordTitle }}</strong>
        </h6>
      </q-card-section>
      <q-card-section class="q-gutter-md">
        <q-select
          v-model="selectedVault"
          label="Select vault"
          :options="vaultOptions"
          option-value="value"
          option-label="label"
          filled
          popup-content-class="select-list-popup"
        />

        <q-select
          v-model="selectedFolder"
          label="Select folder (optional)"
          :options="folderOptions"
          option-value="value"
          option-label="label"
          use-input
          input-debounce="500"
          @filter="searchFolders"
          :loading="folderSearchLoading"
          filled
          clearable
          popup-content-class="select-list-popup"
          :disable="!selectedVault"
          hint="Type to search folders (min. 2 characters). Leave empty to move to vault root."
        >
          <template #selected>
            <div v-if="selectedFolder" class="flex items-center">
              <q-icon :name="selectedFolder.value.iconName" size="sm" class="q-mr-sm" />
              <span>{{ selectedFolder.label }}</span>
            </div>
          </template>
          <template #option="scope">
            <q-item v-bind="scope.itemProps">
              <q-item-section avatar>
                <q-icon :name="scope.opt.value.iconName" size="sm" />
              </q-item-section>
              <q-item-section>
                <q-item-label>{{ scope.opt.label }}</q-item-label>
                <q-item-label caption class="text-grey-6 flex items-center q-gutter-x-sm">
                  <span v-if="scope.opt.value.externalId">
                    <q-icon name="tag" size="xs" />
                    {{ scope.opt.value.externalId }}
                  </span>
                  <span>
                    <q-icon :name="scope.opt.value.vault.iconName" size="xs" />
                    {{ scope.opt.value.vault.name }}
                    <span v-if="scope.opt.value.folder"> > {{ scope.opt.value.folder.name }}</span>
                  </span>
                </q-item-label>
              </q-item-section>
            </q-item>
          </template>
          <template #no-option>
            <q-item>
              <q-item-section class="text-grey">
                {{ folderSearchText.length < 2 ? "Type at least 2 characters to search" : "No folders found" }}
              </q-item-section>
            </q-item>
          </template>
        </q-select>

        <q-banner v-if="validationError" class="bg-negative text-white" dense rounded>
          <template #avatar>
            <q-icon name="warning" />
          </template>
          {{ validationError }}
        </q-banner>

        <q-banner v-else-if="!selectedFolder && canMoveToVaultRoot" class="bg-info text-white" dense rounded>
          <template #avatar>
            <q-icon name="info" />
          </template>
          Password will be moved to the root of the vault.
        </q-banner>

        <q-checkbox
          v-model="stayOnPassword"
          label="Navigate to password after move"
          hint="Follow the password to its new location. Uncheck to stay on this folder/vault to move more passwords."
        />
      </q-card-section>
      <q-card-actions align="right" class="q-pa-md">
        <my-q-btn v-close-popup flat label="Close" :disable="loading" />
        <my-q-btn label="Save" color="primary" :loading="loading" :disable="!!validationError" @click="handleSave" />
      </q-card-actions>
    </my-q-card>
  </q-dialog>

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

<style scoped lang="scss">
.q-card {
  width: 600px;
  max-width: 90vw;
}
</style>
