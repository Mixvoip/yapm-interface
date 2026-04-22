<script setup lang="ts">
import type { AxiosError } from "axios";
import TheTimeBasedShareInfoDialog from "components/TimeBasedShare/TheTimeBasedShareInfoDialog.vue";
import type { QTableColumn } from "quasar";
import { useQuasar } from "quasar";
import { handleGenericAxiosError } from "src/functions/handle-generic-axios-error";
import TimeBasedShareService from "src/services/TimeBasedShareService";
import type { TimeBasedShare } from "src/types/TimeBasedShare/TimeBasedShare";
import { NOTIFICATION_POSITION } from "src/utils/notification-defaults";
import { useAuthStore } from "stores/auth-store";
import { onMounted, ref } from "vue";

/* ============ PROPS ============ */

/* ============ EMITS ============ */

/* ========= LOCAL SCOPE ========= */

const $q = useQuasar();
const { userId } = useAuthStore();

const columns: QTableColumn<TimeBasedShare>[] = [
  {
    name: "actions",
    label: "",
    field: "id",
    align: "center",
  },
  {
    name: "passwordTitle",
    label: "Password",
    field: "passwordTitle",
    align: "left",
  },
  {
    name: "direction",
    label: "Direction",
    field: (row) => (row.sharedBy.id === userId ? "Sent" : "Received"),
    align: "left",
  },
  {
    name: "user",
    label: "User",
    field: (row) => (row.sharedBy.id === userId ? row.sharedWith.username : row.sharedBy.username),
    align: "left",
  },
  {
    name: "expiresAt",
    label: "Expires",
    field: "expiresAt",
    align: "left",
  },
  {
    name: "accessedAt",
    label: "First accessed",
    field: "accessedAt",
    align: "left",
  },
  {
    name: "createdAt",
    label: "Created",
    field: "createdAt",
    align: "left",
  },
];

/* ============= REFS ============ */

const rows = ref<TimeBasedShare[]>([]);
const loading = ref(false);
const confirmRevokeId = ref<string | null>(null);
let confirmTimeout: ReturnType<typeof setTimeout> | undefined = undefined;
const selectedShare = ref<TimeBasedShare | null>(null);
const showShareDialog = ref(false);

/* ============ HOOKS ============ */

onMounted(() => {
  void loadShares();
});

/* =========== METHODS =========== */

async function loadShares() {
  loading.value = true;

  try {
    const res = await TimeBasedShareService.getMyShares();
    rows.value = res.data;
  } catch (err) {
    handleGenericAxiosError(err);
  } finally {
    loading.value = false;
  }
}

function isSent(row: TimeBasedShare): boolean {
  return row.sharedBy.id === userId;
}

function openShareDialog(share: TimeBasedShare) {
  selectedShare.value = share;
  showShareDialog.value = true;
}

async function handleRevokeClick(id: string) {
  if (confirmRevokeId.value !== id) {
    confirmRevokeId.value = id;
    clearTimeout(confirmTimeout);
    confirmTimeout = setTimeout(() => {
      confirmRevokeId.value = null;
    }, 3000);
    return;
  }

  confirmRevokeId.value = null;
  clearTimeout(confirmTimeout);

  try {
    await TimeBasedShareService.revoke(id);
    rows.value = rows.value.filter((row) => row.id !== id);
    $q.notify({
      type: "positive",
      message: "Share revoked successfully",
      position: NOTIFICATION_POSITION,
    });
  } catch (err) {
    handleGenericAxiosError(err as AxiosError);
  }
}
</script>

<template>
  <q-table
    :rows="rows"
    :columns="columns"
    :loading="loading"
    row-key="id"
    flat
    bordered
    hide-pagination
    :rows-per-page-options="[0]"
    table-class="q-table-sticky-headers"
    table-style="max-height: 80vh"
    loading-label="Loading shares..."
    no-data-label="No active time-based shares"
    class="q-ma-md"
  >
    <template #header="headerProps">
      <q-tr>
        <q-th v-for="col in headerProps.cols" :key="col.name" :props="headerProps" :auto-width="col.name === 'actions'">
          {{ col.label }}
        </q-th>
      </q-tr>
    </template>

    <template #body="tableProps">
      <q-tr :props="tableProps">
        <q-td v-for="col in tableProps.cols" :key="col.name" :props="tableProps">
          <template v-if="col.name === 'actions'">
            <q-btn
              flat
              round
              dense
              color="primary"
              icon="visibility"
              size="sm"
              @click="openShareDialog(tableProps.row)"
            >
              <q-tooltip>View share</q-tooltip>
            </q-btn>
            <q-btn
              v-if="isSent(tableProps.row)"
              flat
              round
              dense
              :color="confirmRevokeId === tableProps.row.id ? 'warning' : 'negative'"
              icon="delete"
              size="sm"
              @click="handleRevokeClick(tableProps.row.id)"
            >
              <q-tooltip :class="confirmRevokeId === tableProps.row.id ? 'bg-warning' : 'bg-negative'">
                <template v-if="confirmRevokeId === tableProps.row.id"> Click again to confirm </template>
                <template v-else>Revoke share</template>
              </q-tooltip>
            </q-btn>
          </template>

          <template v-else-if="col.name === 'direction'">
            <q-badge :color="isSent(tableProps.row) ? 'primary' : 'positive'">
              <q-icon :name="isSent(tableProps.row) ? 'arrow_upward' : 'arrow_downward'" size="xs" class="q-mr-xs" />
              {{ col.value }}
            </q-badge>
          </template>

          <template v-else-if="col.name === 'accessedAt'">
            {{ col.value ?? "-" }}
          </template>

          <template v-else>{{ col.value }}</template>
        </q-td>
      </q-tr>
    </template>
  </q-table>

  <TheTimeBasedShareInfoDialog v-if="selectedShare" v-model="showShareDialog" :share-info="selectedShare" />
</template>

<style scoped lang="scss"></style>
