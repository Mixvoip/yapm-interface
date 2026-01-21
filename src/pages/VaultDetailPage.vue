<script setup lang="ts">
import AddButton from "components/AddButton.vue";
import AuditLogDetailsDialog from "components/AuditLog/AuditLogDetailsDialog.vue";
import ChangelogSummary from "components/Changelog/ChangelogSummary.vue";
import VaultDetailsForm from "components/Vault/VaultDetailsForm.vue";
import { storeToRefs } from "pinia";
import { handleGenericAxiosError, handleResourceNotfoundError } from "src/functions/handle-generic-axios-error";
import VaultService from "src/services/VaultService";
import type { ChangelogSummaryResponse } from "src/types/Responses/Changelog/ChangelogSummaryResponse";
import type { GetChangelogResponse } from "src/types/Responses/Changelog/GetChangelogResponse";
import type { GetVaultResponse } from "src/types/Responses/Vault/GetVaultResponse";
import { PermissionHandler } from "src/utils/permission-handler";
import { useAuthStore } from "stores/auth-store";
import { computed, ref, watchEffect } from "vue";
import { useRouter } from "vue-router";

/* ============ PROPS ============ */

const { vaultId } = defineProps<{ vaultId: string }>();

/* ============ EMITS ============ */

/* ========= LOCAL SCOPE ========= */

const $router = useRouter();
const { groupIds, userId } = storeToRefs(useAuthStore());
const hasWriteAccess = computed(() => {
  if (vaultInfo.value === null) {
    return false;
  }

  return PermissionHandler.checkWriteAccess(
    vaultInfo.value.groups,
    groupIds.value,
    vaultInfo.value.users,
    userId.value
  );
});

/* ============= REFS ============ */

const vaultInfo = ref<GetVaultResponse | null>(null);
const changelogSummaries = ref<ChangelogSummaryResponse>([]);
const changelogDetail = ref<GetChangelogResponse | null>(null);
const isLoadingChangelog = ref(false);
const showDetailsDialog = ref(false);

/* ============ HOOKS ============ */

watchEffect(() => {
  void loadVaultInfo();
  void loadChangelogSummary();
});

/* =========== METHODS =========== */

async function loadVaultInfo() {
  vaultInfo.value = null;

  try {
    const response = await VaultService.getVault(vaultId);
    vaultInfo.value = response.data;
  } catch (err) {
    handleResourceNotfoundError(err, $router);
  }
}

async function loadChangelogSummary(all = false) {
  isLoadingChangelog.value = true;

  try {
    const response = await VaultService.getChangelogSummary(vaultId, all);
    changelogSummaries.value = response.data;
    isLoadingChangelog.value = false;
  } catch (err) {
    handleResourceNotfoundError(err, $router);
  } finally {
    isLoadingChangelog.value = false;
  }
}

async function loadChangeLogDetail(logId: string) {
  changelogDetail.value = null;

  try {
    const response = await VaultService.getChangelog(vaultId, logId);
    changelogDetail.value = response.data;
    showDetailsDialog.value = true;
  } catch (err) {
    handleGenericAxiosError(err);
  }
}

function redirect(id: string, type: "folder" | "password") {
  if (type === "password") {
    return;
  }

  void $router.push(`/vault/${vaultId}/${type}/${id}`);
}

function onVaultUpdated() {
  void loadVaultInfo();
  void loadChangelogSummary();
}

function onReload(all: boolean) {
  void loadChangelogSummary(all);
}
</script>

<template>
  <q-page v-if="vaultInfo !== null" class="q-pa-md">
    <VaultDetailsForm
      :vault-info="vaultInfo"
      :has-write-access="hasWriteAccess"
      @vault-updated="onVaultUpdated"
      @permissions-updated="onVaultUpdated"
      @icon-updated="loadChangelogSummary"
    >
      <template #actions>
        <AddButton v-if="hasWriteAccess" :vault-id="vaultId" color="primary" @resource-created="redirect" />
      </template>
    </VaultDetailsForm>

    <div class="q-mt-sm q-mb-lg">
      <ChangelogSummary
        :changelog-summaries="changelogSummaries"
        :entity-id="vaultId"
        :is-loading="isLoadingChangelog"
        @entry-clicked="loadChangeLogDetail"
        @reload="onReload"
      />
    </div>

    <AuditLogDetailsDialog v-model="showDetailsDialog" :audit-log="changelogDetail" />
  </q-page>
  <div v-else class="column flex-center">
    <q-spinner color="primary" size="5em" />
    <p class="q-mt-md text-grey-6 text-h6">Loading vault</p>
  </div>
</template>

<style scoped lang="scss"></style>
