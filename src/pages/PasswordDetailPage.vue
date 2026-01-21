<script setup lang="ts">
import AuditLogDetailsDialog from "components/AuditLog/AuditLogDetailsDialog.vue";
import ChangelogSummary from "components/Changelog/ChangelogSummary.vue";
import PasswordDetailsForm from "components/Password/PasswordDetailsForm.vue";
import { storeToRefs } from "pinia";
import { handleGenericAxiosError, handleResourceNotfoundError } from "src/functions/handle-generic-axios-error";
import PasswordService from "src/services/PasswordService";
import type { ChangelogSummaryResponse } from "src/types/Responses/Changelog/ChangelogSummaryResponse";
import type { GetChangelogResponse } from "src/types/Responses/Changelog/GetChangelogResponse";
import type { GetPasswordResponse } from "src/types/Responses/Password/GetPasswordResponse";
import { PermissionHandler } from "src/utils/permission-handler";
import { useAuthStore } from "stores/auth-store";
import { computed, ref, watchEffect } from "vue";
import { useRouter } from "vue-router";

/* ============ PROPS ============ */

const { vaultId, passwordId } = defineProps<{ vaultId: string; passwordId: string }>();

/* ============ EMITS ============ */

/* ========= LOCAL SCOPE ========= */

const $router = useRouter();
const { groupIds, userId } = storeToRefs(useAuthStore());

/* ============= REFS ============ */

const passwordInfo = ref<GetPasswordResponse | null>(null);
const changelogSummaries = ref<ChangelogSummaryResponse>([]);
const changelogDetail = ref<GetChangelogResponse | null>(null);
const showDetailsDialog = ref(false);
const isLoadingChangelog = ref(false);

const hasWriteAccess = computed(() => {
  if (passwordInfo.value === null) {
    return false;
  }

  return PermissionHandler.checkWriteAccess(
    passwordInfo.value.groups,
    groupIds.value,
    passwordInfo.value.users,
    userId.value
  );
});

/* ============ HOOKS ============ */

watchEffect(() => {
  void loadPasswordInfo();
  void loadChangelogSummary();
});

/* =========== METHODS =========== */

async function loadPasswordInfo() {
  passwordInfo.value = null;

  try {
    const response = await PasswordService.getPassword(passwordId);
    passwordInfo.value = response.data;
  } catch (err) {
    handleResourceNotfoundError(err, $router);
  }
}

async function loadChangelogSummary(all: boolean = false) {
  isLoadingChangelog.value = true;

  try {
    const response = await PasswordService.getChangelogSummary(passwordId, all);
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
    const response = await PasswordService.getChangelog(passwordId, logId);
    changelogDetail.value = response.data;
    showDetailsDialog.value = true;
  } catch (err) {
    handleGenericAxiosError(err);
  }
}

function onPasswordUpdated() {
  // Force a reload to get the latest data including updated timestamps
  void loadPasswordInfo();
  void loadChangelogSummary();
}

function onReload(all: boolean) {
  void loadChangelogSummary(all);
}
</script>

<template>
  <q-page v-if="passwordInfo !== null" class="q-pa-md">
    <PasswordDetailsForm
      :password-info="passwordInfo"
      :vault-id="vaultId"
      :password-id="passwordId"
      :has-write-access="hasWriteAccess"
      @password-updated="onPasswordUpdated"
      @sensitive-data-updated="loadChangelogSummary"
      @permissions-updated="onPasswordUpdated"
    />
    <div class="q-mt-sm">
      <ChangelogSummary
        :changelog-summaries="changelogSummaries"
        :entity-id="passwordId"
        :isLoading="isLoadingChangelog"
        @entry-clicked="loadChangeLogDetail"
        @reload="onReload"
      />
    </div>
    <AuditLogDetailsDialog v-model="showDetailsDialog" :audit-log="changelogDetail" />
  </q-page>
  <div v-else class="column flex-center">
    <q-spinner color="primary" size="5em" />
    <p class="q-mt-md text-grey-6 text-h6">Loading password</p>
  </div>
</template>

<style scoped lang="scss"></style>
