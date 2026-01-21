<script setup lang="ts">
import AddButton from "components/AddButton.vue";
import AuditLogDetailsDialog from "components/AuditLog/AuditLogDetailsDialog.vue";
import ChangelogSummary from "components/Changelog/ChangelogSummary.vue";
import FolderDetailsForm from "components/Folder/FolderDetailsForm.vue";
import PasswordsTable from "components/Password/PasswordsTable.vue";
import { storeToRefs } from "pinia";
import { handleGenericAxiosError, handleResourceNotfoundError } from "src/functions/handle-generic-axios-error";
import FolderService from "src/services/FolderService";
import type { ChangelogSummaryResponse } from "src/types/Responses/Changelog/ChangelogSummaryResponse";
import type { GetChangelogResponse } from "src/types/Responses/Changelog/GetChangelogResponse";
import type { GetFolderResponse } from "src/types/Responses/Folder/GetFolderResponse";
import { PermissionHandler } from "src/utils/permission-handler";
import { useAuthStore } from "stores/auth-store";
import { computed, ref, watchEffect } from "vue";
import { useRouter } from "vue-router";

/* ============ PROPS ============ */

const { vaultId, folderId } = defineProps<{ vaultId: string; folderId: string }>();

/* ============ EMITS ============ */

/* ========= LOCAL SCOPE ========= */

const $router = useRouter();
const { groupIds, userId } = storeToRefs(useAuthStore());

/* ============= REFS ============ */

const folderInfo = ref<GetFolderResponse | null>(null);
const changelogSummaries = ref<ChangelogSummaryResponse>([]);
const changelogDetail = ref<GetChangelogResponse | null>(null);
const showDetailsDialog = ref(false);
const isLoadingChangelog = ref(false);

const hasWriteAccess = computed(() => {
  if (folderInfo.value === null) {
    return false;
  }

  return PermissionHandler.checkWriteAccess(
    folderInfo.value.groups,
    groupIds.value,
    folderInfo.value.users,
    userId.value
  );
});

/* ============ HOOKS ============ */

watchEffect(() => {
  void loadFolderInfo();
  void loadChangelogSummary();
});

/* =========== METHODS =========== */

async function loadFolderInfo() {
  folderInfo.value = null;

  try {
    const response = await FolderService.getFolder(folderId);
    folderInfo.value = response.data;
  } catch (err) {
    handleResourceNotfoundError(err, $router);
  }
}

async function loadChangelogSummary(all = false) {
  isLoadingChangelog.value = true;

  try {
    const response = await FolderService.getChangelogSummary(folderId, all);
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
    const response = await FolderService.getChangelog(folderId, logId);
    changelogDetail.value = response.data;
    showDetailsDialog.value = true;
  } catch (err) {
    handleGenericAxiosError(err);
  }
}

function onFolderUpdated() {
  void loadFolderInfo();
  void loadChangelogSummary();
}

function redirect(id: string, type: "folder" | "password") {
  if (type === "password") {
    onFolderUpdated();
    return;
  }

  void $router.push(`/vault/${vaultId}/${type}/${id}`);
}

function onReload(all: boolean) {
  void loadChangelogSummary(all);
}
</script>

<template>
  <q-page v-if="folderInfo !== null" class="q-pa-md">
    <FolderDetailsForm
      :folder-info="folderInfo"
      :vault-id="vaultId"
      :folder-id="folderId"
      :has-write-access="hasWriteAccess"
      @folder-updated="onFolderUpdated"
      @permissions-updated="onFolderUpdated"
      @icon-updated="onFolderUpdated"
    >
      <template #actions>
        <AddButton
          v-if="hasWriteAccess"
          :vault-id="vaultId"
          color="primary"
          :folder="folderInfo"
          @resource-created="redirect"
        />
      </template>
    </FolderDetailsForm>

    <PasswordsTable :folder-id="folderId" :vault-id="vaultId" class="q-mt-sm" />

    <div class="q-mt-sm">
      <ChangelogSummary
        :changelog-summaries="changelogSummaries"
        :entity-id="folderId"
        :is-loading="isLoadingChangelog"
        @entry-clicked="loadChangeLogDetail"
        @reload="onReload"
      />
    </div>

    <AuditLogDetailsDialog v-model="showDetailsDialog" :audit-log="changelogDetail" />
  </q-page>
  <div v-else class="column flex-center">
    <q-spinner color="primary" size="5em" />
    <p class="q-mt-md text-grey-6 text-h6">Loading folder</p>
  </div>
</template>

<style scoped lang="scss"></style>
