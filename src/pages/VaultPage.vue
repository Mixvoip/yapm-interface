<script setup lang="ts">
import FolderTree from "components/Vault/FolderTree.vue";
import { storeToRefs } from "pinia";
import { PermissionHandler } from "src/utils/permission-handler";
import { useAuthStore } from "stores/auth-store";
import { useVaultStore } from "stores/vault-store";
import { computed } from "vue";
import { useRouter } from "vue-router";

/* ============ PROPS ============ */

const { vaultId, folderId, passwordId } = defineProps<{
  vaultId: string;
  folderId?: string;
  passwordId?: string;
}>();

/* ============ EMITS ============ */

/* ========= LOCAL SCOPE ========= */

const $router = useRouter();
const { groupIds, userId } = storeToRefs(useAuthStore());
const { getVault } = useVaultStore();

/* ============= REFS ============ */

const hasWriteAccess = computed(() => {
  const vault = getVault(vaultId);
  if (vault === undefined) {
    return false;
  }

  return PermissionHandler.checkWriteAccess(vault.groups, groupIds.value, vault.users, userId.value);
});

/* =========== METHODS =========== */

function navigateToItem(id: string, type: "folder" | "password") {
  void $router.push(`/vault/${vaultId}/${type}/${id}`);
}

function onItemSelected({ id, type }: { id: string; type: "folder" | "password" }) {
  navigateToItem(id, type);
}

function onResourceCreated(id: string, type: "folder" | "password") {
  if (type === "password") {
    return;
  }

  navigateToItem(id, type);
}
</script>

<template>
  <q-page class="row full-height">
    <div class="col-3 col-lg-2">
      <FolderTree
        :vault-id="vaultId"
        :selected-folder-id="folderId"
        :selected-password-id="passwordId"
        :has-write-access="hasWriteAccess"
        @item-selected="onItemSelected"
        @resource-created="onResourceCreated"
      />
    </div>
    <div class="col scrolling-panel">
      <router-view />
    </div>
  </q-page>
</template>

<style scoped lang="scss">
.scrolling-panel {
  height: 100vh;
  overflow: auto;
}
</style>
