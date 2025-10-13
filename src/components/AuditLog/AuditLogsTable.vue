<script setup lang="ts">
import AuditLogDetailsDialog from "components/AuditLog/AuditLogDetailsDialog.vue";
import AutoSelect from "components/AutoSelect.vue";
import DatePickerInput from "components/DatePickerInput.vue";
import type { QTableColumn } from "quasar";
import { AuditAction } from "src/enums/AuditAction";
import { handleGenericAxiosError } from "src/functions/handle-generic-axios-error";
import AuditLogService from "src/services/AuditLogService";
import UserService from "src/services/UserService";
import type { AuditLog } from "src/types/AuditLog/AuditLog";
import type { UserMinimised } from "src/types/User/UserMinimised";
import { onMounted, ref } from "vue";

/* ============ PROPS ============ */
const props = defineProps<{ search?: string }>();

/* ============ EMITS ============ */

/* ========= LOCAL SCOPE ========= */
const columns: QTableColumn<AuditLog>[] = [
  { name: "actions", label: "", field: "id", align: "center" },
  { name: "actionType", label: "Action type", field: "actionType", align: "left" },
  { name: "entityType", label: "Entity type", field: "entityType", align: "left" },
  { name: "metadata", label: "Metadata", field: "metadata", align: "left" },
  { name: "userEmail", label: "User email", field: "userEmail", align: "left" },
  { name: "ipAddress", label: "IP address", field: "ipAddress", align: "left" },
  { name: "userAgent", label: "User agent", field: "userAgent", align: "left" },
  { name: "createdAt", label: "Created at", field: "createdAt", align: "left" },
];
const limit = 50;

// Create options for AuditAction select
const auditActionOptions = Object.values(AuditAction).map((action) => ({
  label: action,
  value: action,
}));

/* ============= REFS ============ */
const rows = ref<AuditLog[]>([]);
const loading = ref(false);
const hasApiError = ref(false);
const nextPageUrl = ref<string | null>(null);
const showDetailsDialog = ref(false);
const selectedAuditLog = ref<AuditLog | null>(null);

// Current filter refs (what user is typing)
const search = ref(props.search ?? "");
const selectedUser = ref<string | null>(null);
const selectedActionType = ref<string | null>(null);
const startDate = ref("");
const endDate = ref("");

const storedFilters = ref<{
  search: string;
  userId: string | null;
  actionType: string | null;
  startDate: string;
  endDate: string;
} | null>(null);

// Options for selects
const users = ref<UserMinimised[]>([]);
const loadingUsers = ref(false);

// Validation refs
const startDateError = ref("");
const endDateError = ref("");
const dateRangeError = ref("");

/* ============ HOOKS ============ */
onMounted(() => {
  void loadUsers();
  void loadAuditLogs(true); // Initial load
});

/* =========== METHODS =========== */
async function loadUsers(search = "") {
  loadingUsers.value = true;
  try {
    const response = await UserService.getUsersList(search);
    users.value = response.data;
  } catch (err) {
    handleGenericAxiosError(err);
  } finally {
    loadingUsers.value = false;
  }
}

async function loadAuditLogs(isNewSearch = false) {
  // Prevent loading if there's an API error or already loading
  if (loading.value || (hasApiError.value && !isNewSearch)) {
    return;
  }

  // For new searches, validate current inputs and store them
  if (isNewSearch) {
    if (!validateDateInputs()) {
      return;
    }

    // Store current filter values for virtual scroll
    storedFilters.value = {
      search: search.value,
      userId: selectedUser.value,
      actionType: selectedActionType.value,
      startDate: startDate.value,
      endDate: endDate.value,
    };

    // Reset state for new search
    hasApiError.value = false;
    nextPageUrl.value = null;
  }

  // For virtual scroll, check if we have more pages to load
  if (!isNewSearch && nextPageUrl.value === null) {
    return; // No more pages
  }

  // Use stored filters (not current input values) for consistency
  const filtersToUse = storedFilters.value;
  if (filtersToUse === null) {
    return;
  }

  loading.value = true;

  try {
    let response;

    if (isNewSearch || !nextPageUrl.value) {
      // First page or new search
      const params = {
        search: filtersToUse.search,
        page: 1,
        limit: limit,
        userId: filtersToUse.userId || undefined,
        actionType: filtersToUse.actionType || undefined,
        startDate: filtersToUse.startDate || undefined,
        endDate: filtersToUse.endDate || undefined,
      };
      response = await AuditLogService.getAuditLogsList(params);
    } else {
      // Use next page URL for virtual scroll
      response = await AuditLogService.getAuditLogsListFromUrl(nextPageUrl.value);
    }

    const data = response.data.data;
    const pagination = response.data.pagination;

    // Update next page URL from pagination
    nextPageUrl.value = pagination.next;

    if (isNewSearch) {
      // Replace rows for new search
      rows.value = data;
    } else {
      // Append rows for virtual scroll
      rows.value.push(...data);
    }

    // Clear any previous API errors
    hasApiError.value = false;
  } catch (err) {
    hasApiError.value = true; // Prevent further virtual scroll attempts
    handleGenericAxiosError(err);
  } finally {
    loading.value = false;
  }
}

function resetAndLoadAuditLogs() {
  // Clear any existing validation errors
  startDateError.value = "";
  endDateError.value = "";
  dateRangeError.value = "";
  hasApiError.value = false;

  void loadAuditLogs(true); // This is a new search
}

function validateDateTime(value: string): boolean {
  const date = new Date(value);
  return !(isNaN(date.getTime()) || date.toString() === "Invalid Date" || value.length < 7);
}

function validateDateInputs(): boolean {
  startDateError.value = "";
  endDateError.value = "";
  dateRangeError.value = "";

  let isValid = true;

  // Validate start date
  if (startDate.value !== "" && startDate.value !== null) {
    if (!validateDateTime(startDate.value)) {
      startDateError.value = "Please enter a valid date.";
      isValid = false;
    }
  }

  // Validate end date
  if (endDate.value !== "" && endDate.value !== null) {
    if (!validateDateTime(endDate.value)) {
      endDateError.value = "Please enter a valid date.";
      isValid = false;
    }
  }

  // Validate date range (only if both dates are valid)
  if (isValid && startDate.value !== "" && endDate.value !== "" && startDate.value !== null && endDate.value !== null) {
    const startDateTime = new Date(startDate.value);
    const endDateTime = new Date(endDate.value);

    if (startDateTime > endDateTime) {
      dateRangeError.value = "Start date cannot be after end date";
      endDateError.value = "End date must be after start date";
      isValid = false;
    }
  }

  return isValid;
}

function onVirtualScroll(event: { to: number }) {
  // Don't trigger virtual scroll if there's an API error
  if (hasApiError.value || !nextPageUrl.value) {
    return;
  }

  const threshold = 10;
  if (event.to >= rows.value.length - threshold) {
    void loadAuditLogs(false); // This is a virtual scroll, not a new search
  }
}

function formatGenericValue(value: string | null): string {
  if (value === null) {
    return "—";
  }
  return value;
}

function shouldShowTooltip(value: string | null): boolean {
  return value !== null && value.length > 30;
}

function getEntityTypeShort(entityType: string | null): string {
  if (entityType === null) {
    return "—";
  }
  const parts = entityType.split("\\");
  return parts[parts.length - 1] ?? "";
}

function showDetails(auditLog: AuditLog) {
  selectedAuditLog.value = auditLog;
  showDetailsDialog.value = true;
}

function resetFilters() {
  search.value = "";
  selectedUser.value = null;
  selectedActionType.value = null;
  startDate.value = "";
  endDate.value = "";
  startDateError.value = "";
  endDateError.value = "";
  dateRangeError.value = "";
  hasApiError.value = false;
  storedFilters.value = null;
  nextPageUrl.value = null;
  resetAndLoadAuditLogs();
}

function onStartDateChange() {
  startDateError.value = "";
  dateRangeError.value = "";
  if (endDateError.value === "End date must be after start date") {
    endDateError.value = "";
  }
}

function onEndDateChange() {
  endDateError.value = "";
  dateRangeError.value = "";
}

function filterUsers(val: string, update: (fn: () => void) => void) {
  update(() => {
    void loadUsers(val);
  });
}

function onKeyup(event: KeyboardEvent) {
  if (event.key === "Enter") {
    resetAndLoadAuditLogs();
  }
}
</script>

<template>
  <q-table
    :rows="rows"
    :loading="loading"
    :columns="columns"
    row-key="id"
    flat
    bordered
    hide-pagination
    :rows-per-page-options="[0]"
    table-class="q-table-sticky-headers"
    table-style="max-height: 785px"
    loading-label="Loading auditLogs..."
    no-data-label="No auditLogs found"
    class="q-ma-md"
    virtual-scroll
    :virtual-scroll-item-size="48"
    @virtual-scroll="onVirtualScroll"
  >
    <template #top>
      <div class="row q-gutter-sm">
        <q-input v-model="search" label="Search" dense filled clearable class="input" @keyup="onKeyup">
          <template #append>
            <q-icon name="search" />
          </template>
        </q-input>

        <q-select
          v-model="selectedUser"
          label="Filter by user"
          :options="users"
          option-label="email"
          option-value="id"
          emit-value
          map-options
          :use-input="!selectedUser"
          input-debounce="300"
          dense
          filled
          clearable
          :loading="loadingUsers"
          class="input"
          @filter="filterUsers"
          @keyup="onKeyup"
        />

        <q-select
          v-model="selectedActionType"
          label="Action type"
          :options="auditActionOptions"
          option-label="label"
          option-value="value"
          emit-value
          map-options
          dense
          filled
          clearable
          class="input"
        />

        <DatePickerInput
          v-model="startDate"
          label="Start date"
          dense
          filled
          clearable
          class="input"
          :error="startDateError !== ''"
          :error-message="startDateError"
          @keyup="onKeyup"
          @update:model-value="onStartDateChange"
        />

        <DatePickerInput
          v-model="endDate"
          label="End date"
          dense
          filled
          clearable
          class="input"
          :error="endDateError !== ''"
          :error-message="endDateError"
          @keyup="onKeyup"
          @update:model-value="onEndDateChange"
        />

        <my-q-btn label="Search" color="primary" icon="search" class="bottom-margin" @click="resetAndLoadAuditLogs" />
        <my-q-btn label="Reset" color="secondary" icon="refresh" class="bottom-margin" @click="resetFilters" />
      </div>
    </template>

    <template #header="props">
      <q-tr>
        <q-th v-for="col in props.cols" :key="col.name" :props="props" :auto-width="col.name === 'actions'">
          {{ col.label }}
        </q-th>
      </q-tr>
    </template>

    <template #body="props">
      <q-tr :props="props">
        <q-td v-for="col in props.cols" :key="col.name" :props="props">
          <template v-if="col.name === 'actions'">
            <q-btn flat round dense color="primary" icon="visibility" size="sm" @click="showDetails(props.row)">
              <q-tooltip>Show Details</q-tooltip>
            </q-btn>
          </template>

          <template v-else-if="col.name === 'entityType'">
            <div class="truncated-cell">
              <span class="truncated-text">{{ getEntityTypeShort(props.row.entityType) }}</span>
              <q-tooltip v-if="props.row.entityType" anchor="top middle" self="bottom middle" :offset="[0, 10]">
                {{ props.row.entityType }}
              </q-tooltip>
            </div>
          </template>

          <template v-else-if="col.name === 'metadata'">
            <div class="truncated-cell">
              <span class="truncated-text">{{ formatGenericValue(props.row.metadata) }}</span>
              <q-tooltip
                v-if="shouldShowTooltip(props.row.metadata)"
                anchor="top middle"
                self="bottom middle"
                :offset="[0, 10]"
              >
                {{ props.row.metadata }}
              </q-tooltip>
            </div>
          </template>

          <template v-else-if="col.name === 'userAgent'">
            <div class="truncated-cell">
              <span class="truncated-text">{{ formatGenericValue(props.row.userAgent) }}</span>
              <q-tooltip
                v-if="shouldShowTooltip(props.row.userAgent)"
                anchor="top middle"
                self="bottom middle"
                :offset="[0, 10]"
              >
                {{ props.row.userAgent }}
              </q-tooltip>
            </div>
          </template>

          <template v-else-if="col.name === 'userEmail'">
            <div class="truncated-cell">
              <span class="truncated-text">{{ formatGenericValue(props.row.userEmail) }}</span>
              <q-tooltip
                v-if="shouldShowTooltip(props.row.userEmail)"
                anchor="top middle"
                self="bottom middle"
                :offset="[0, 10]"
              >
                {{ props.row.userEmail }}
              </q-tooltip>
            </div>
          </template>

          <template v-else-if="col.name === 'ipAddress' || col.name === 'createdAt'">
            <AutoSelect>{{ col.value }}</AutoSelect>
          </template>

          <template v-else>{{ col.value }}</template>
        </q-td>
      </q-tr>
    </template>
  </q-table>

  <AuditLogDetailsDialog v-model="showDetailsDialog" :audit-log="selectedAuditLog" />
</template>

<style scoped lang="scss">
.input {
  width: 200px;
}

.truncated-cell {
  max-width: 200px;
  position: relative;
}

.truncated-text {
  display: block;
  width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.bottom-margin {
  margin-bottom: 20px;
}
</style>
