<script setup lang="ts">
import TheCreateFolderDialog from "components/Folder/TheCreateFolderDialog.vue";
import TheCreatePasswordDialog from "components/Password/TheCreatePasswordDialog.vue";
import type { FolderWithGroups } from "src/types/Folder/FolderWithGroups";
import { useVaultStore } from "stores/vault-store";
import { computed, ref } from "vue";

/* ============ PROPS ============ */

const props = withDefaults(
  defineProps<{
    vaultId: string;
    color: string;
    folder?: FolderWithGroups;
    direction?: "up" | "down";
    label?: string;
  }>(),
  {
    label: "Add",
  }
);
/* ============ EMITS ============ */

const emit = defineEmits<{ resourceCreated: [id: string, type: "folder" | "password"] }>();

/* ========= LOCAL SCOPE ========= */

const directionClass = props.direction ?? "down";
const { getVault } = useVaultStore();

/* ============= REFS ============ */

const showPasswordDialog = ref(false);
const showFolderDialog = ref(false);

const dropDownIcon = computed(() => (directionClass === "up" ? "arrow_drop_up" : "arrow_drop_down"));
const menuAnchor = computed(() => (directionClass === "up" ? "top right" : "bottom left"));
const menuSelf = computed(() => (directionClass === "up" ? "bottom right" : "top left"));
const allowPasswordCreation = computed(() => {
  const vault = getVault(props.vaultId);
  if (vault === undefined) {
    return false;
  }

  if (props.folder !== undefined) {
    return true;
  }

  return vault.allowPasswordsAtRoot;
});

const destination = computed(() => {
  const vaultName = getVault(props.vaultId)?.name ?? "vault";
  return props.folder === undefined ? vaultName : props.folder.name;
});

/* ============ HOOKS ============ */

/* =========== METHODS =========== */
function emitResourceCreated(id: string, type: "folder" | "password") {
  emit("resourceCreated", id, type);
}
</script>

<template>
  <q-btn-dropdown
    auto-close
    :menu-anchor="menuAnchor"
    :menu-self="menuSelf"
    :menu-offset="[0, 5]"
    :dropdown-icon="dropDownIcon"
    no-caps
    unelevated
    :label="label"
    :color="color"
    class="q-mr-sm"
  >
    <q-list>
      <q-item v-if="allowPasswordCreation" clickable @click="showPasswordDialog = true">
        <q-item-section avatar>
          <q-icon name="vpn_key" />
        </q-item-section>
        <q-item-section>
          <q-item-label>Password</q-item-label>
          <q-item-label caption lines="2">Create a new password in {{ destination }}</q-item-label>
        </q-item-section>
      </q-item>
      <q-separator v-if="allowPasswordCreation" />
      <q-item clickable @click="showFolderDialog = true">
        <q-item-section avatar>
          <q-icon name="folder" />
        </q-item-section>
        <q-item-section>
          <q-item-label>Folder</q-item-label>
          <q-item-label caption lines="2">Create a new folder in {{ destination }}</q-item-label>
        </q-item-section>
      </q-item>
    </q-list>
  </q-btn-dropdown>

  <TheCreateFolderDialog
    v-model="showFolderDialog"
    :vault-id="vaultId"
    :folder="folder"
    @folder-created="emitResourceCreated($event, 'folder')"
  />
  <TheCreatePasswordDialog
    v-model="showPasswordDialog"
    :vault-id="vaultId"
    :folder="folder"
    @password-created="emitResourceCreated($event, 'password')"
  />
</template>

<style scoped lang="scss">
.q-list {
  width: 300px;
}
</style>
