<script setup lang="ts">
import IconPicker from "components/IconPicker.vue";
import { useQuasar } from "quasar";
import { handleGenericAxiosError } from "src/functions/handle-generic-axios-error";
import FolderService from "src/services/FolderService";
import VaultService from "src/services/VaultService";
import type { PatchFolderResponse } from "src/types/Responses/Folder/PatchFolderResponse";
import type { PatchVaultResponse } from "src/types/Responses/Vault/PatchVaultResponse";
import { NOTIFICATION_POSITION } from "src/utils/notification-defaults";
import { ref } from "vue";

/* ============ PROPS ============ */

const modelValue = defineModel<boolean>({ required: true });

const props = defineProps<{
  entityType: "vault" | "folder";
  entityId: string;
  iconName: string;
}>();

/* ============ EMITS ============ */

const emit = defineEmits<{
  "vault-icon-updated": [vault: PatchVaultResponse];
  "folder-icon-updated": [folder: PatchFolderResponse];
}>();

/* ========= LOCAL SCOPE ========= */

const { notify } = useQuasar();

/* ============= REFS ============ */

const loading = ref(false);
const icon = ref(props.iconName);

/* ============ HOOKS ============ */

/* =========== METHODS =========== */

async function saveIcon() {
  loading.value = true;
  if (icon.value === props.iconName) {
    modelValue.value = false;
    return;
  }

  try {
    let res;
    if (props.entityType === "vault") {
      res = await VaultService.patchVault(props.entityId, { iconName: icon.value });
      emit("vault-icon-updated", res.data);
    } else {
      res = await FolderService.patchFolder(props.entityId, { iconName: icon.value });
      emit("folder-icon-updated", res.data);
    }

    onSave();
  } catch (err) {
    handleGenericAxiosError(err);
  } finally {
    loading.value = false;
  }
}

function onSave() {
  notify({ type: "positive", message: "Icon updated successfully", position: NOTIFICATION_POSITION });
  modelValue.value = false;
  window.dispatchEvent(new CustomEvent("vault:reload"));
}
</script>

<template>
  <q-dialog v-model="modelValue">
    <my-q-card>
      <q-card-section>
        <h6>Change icon</h6>
      </q-card-section>

      <q-card-section>
        <my-q-form @submit.prevent="saveIcon">
          <IconPicker v-model="icon" />

          <q-card-actions align="right" class="q-mt-xl">
            <my-q-btn v-close-popup flat label="Cancel" />
            <my-q-btn label="Save" type="submit" color="primary" :loading="loading" />
          </q-card-actions>
        </my-q-form>
      </q-card-section>
    </my-q-card>
  </q-dialog>
</template>

<style scoped lang="scss">
.q-card {
  width: 400px;
}
</style>
