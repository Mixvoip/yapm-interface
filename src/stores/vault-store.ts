import { defineStore } from "pinia";
import UserService from "src/services/UserService";
import type {
  VaultMinimisedWithGroupsAndMandatoryFields
} from "src/types/Vault/VaultMinimisedWithGroupsAndMandatoryFields";
import { computed, ref } from "vue";

export const useVaultStore = defineStore("vault", () => {
  const vaults = ref<VaultMinimisedWithGroupsAndMandatoryFields[]>([]);
  const vaultIds = computed(() => vaults.value.map((v) => v.id));
  const privateVault = ref<VaultMinimisedWithGroupsAndMandatoryFields | null>(null);
  const privateVaultId = ref("");

  async function loadVaults(userId: string) {
    try {
      const response = await UserService.getVaults(userId);
      vaults.value = response.data;
      privateVault.value = vaults.value.find((v) => v.private === true) ?? null;
      privateVaultId.value = privateVault.value?.id ?? "";
    } catch (err) {
      console.error(err);
    }
  }

  function getVault(vaultId: string): VaultMinimisedWithGroupsAndMandatoryFields | undefined {
    return vaults.value.find((v) => v.id === vaultId);
  }

  function resetVaults() {
    vaults.value = [];
  }

  return {
    vaults,
    vaultIds,
    privateVault,
    privateVaultId,
    loadVaults,
    resetVaults,
    getVault,
  };
});
