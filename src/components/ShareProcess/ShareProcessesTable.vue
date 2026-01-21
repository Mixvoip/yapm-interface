<script setup lang="ts">
import DatePickerInput from "components/DatePickerInput.vue";
import DateWithInfo from "components/DateWithInfo.vue";
import PermissionsAccess from "components/Permissions/PermissionsAccess.vue";
import type { QTableColumn } from "quasar";
import { Status } from "src/enums/ShareProcess/Status";
import { TargetType } from "src/enums/ShareProcess/TargetType";
import { handleGenericAxiosError } from "src/functions/handle-generic-axios-error";
import ShareProcessService from "src/services/ShareProcessService";
import UserService from "src/services/UserService";
import type { RequestUserPermissionsWithName } from "src/types/Requests/User/RequestUserPermissionsWithName";
import type { ShareProcess } from "src/types/ShareProcess/ShareProcess";
import type { UserMinimised } from "src/types/User/UserMinimised";
import { onMounted, ref } from "vue";

/* ============ PROPS ============ */
const props = defineProps<{
  search?: string;
  forcedUserEmail?: string | null;
  disableUserFilter?: boolean;
}>();

/* ============ EMITS ============ */

/* ========= LOCAL SCOPE ========= */
const columns: QTableColumn<ShareProcess>[] = [
  {
    name: "metadata",
    label: "Metadata",
    field: "metadata",
    align: "left",
  },
  {
    name: "targetType",
    label: "Target type",
    field: "targetType",
    align: "left",
  },
  {
    name: "status",
    label: "Status",
    field: "status",
    align: "left",
  },
  {
    name: "cascade",
    label: "Cascade",
    field: "cascade",
    align: "center",
  },
  {
    name: "requestedPermissions",
    label: "Requested permissions",
    field: "requestedGroups",
    align: "left",
  },
  {
    name: "processedItems",
    label: "Processed items",
    field: "processedItems",
    align: "left",
  },
  {
    name: "failedItems",
    label: "Failed items",
    field: "failedItems",
    align: "left",
  },
  {
    name: "created",
    label: "Created",
    field: "createdAt",
    align: "left",
  },
  {
    name: "startedAt",
    label: "Started",
    field: "startedAt",
    align: "left",
  },
  {
    name: "updatedAt",
    label: "Updated",
    field: "updatedAt",
    align: "left",
  },
  {
    name: "finishedAt",
    label: "Finished",
    field: "finishedAt",
    align: "left",
  },
];
const limit = 50;

const targetTypeOptions = Object.values(TargetType).map((type) => ({
  label: type,
  value: type,
}));

const statusOptions = Object.values(Status).map((status) => ({
  label: status,
  value: status,
}));

/* ============= REFS ============ */
const rows = ref<ShareProcess[]>([]);
const loading = ref(false);
const hasApiError = ref(false);
const nextPageUrl = ref<string | null>(null);

// Current filter refs (what user is typing)
const search = ref(props.search ?? "");
const selectedUser = ref<string | null>(props.forcedUserEmail ?? null);
const selectedStatus = ref<string | null>(null);
const selectedTarget = ref<string | null>(null);
const startDate = ref("");
const endDate = ref("");

const storedFilters = ref<{
  search: string;
  userEmail: string | null;
  status: string | null;
  targetType: string | null;
  startDate: string;
  endDate: string;
} | null>(null);

const users = ref<UserMinimised[]>([]);
const loadingUsers = ref(false);

const startDateError = ref("");
const endDateError = ref("");
const dateRangeError = ref("");

/* ============ HOOKS ============ */
onMounted(() => {
  if (!props.disableUserFilter) {
    void loadUsers();
  }

  void loadShareProcesses(true);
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

async function loadShareProcesses(isNewSearch = false) {
  if (loading.value || (hasApiError.value && !isNewSearch)) {
    return;
  }

  if (isNewSearch) {
    if (!validateDateInputs()) {
      return;
    }

    storedFilters.value = {
      search: search.value,
      userEmail: props.forcedUserEmail ?? selectedUser.value,
      status: selectedStatus.value,
      targetType: selectedTarget.value,
      startDate: startDate.value,
      endDate: endDate.value,
    };

    hasApiError.value = false;
    nextPageUrl.value = null;
  }

  if (!isNewSearch && nextPageUrl.value === null) {
    return;
  }

  const filtersToUse = storedFilters.value;
  if (filtersToUse === null) {
    return;
  }

  loading.value = true;
  try {
    let response;

    if (isNewSearch || !nextPageUrl.value) {
      const params = {
        search: filtersToUse.search,
        page: 1,
        limit: limit,
        userEmail: filtersToUse.userEmail || undefined,
        targetType: filtersToUse.targetType || undefined,
        status: filtersToUse.status || undefined,
        startDate: filtersToUse.startDate || undefined,
        endDate: filtersToUse.endDate || undefined,
      };

      response = await ShareProcessService.getShareProcessList(params);
    } else {
      response = await ShareProcessService.getShareProcessListFromUrl(nextPageUrl.value);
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
    hasApiError.value = true;
    handleGenericAxiosError(err);
  } finally {
    loading.value = false;
  }
}

function resetAndLoadShareProcesses() {
  // Clear any existing validation errors
  startDateError.value = "";
  endDateError.value = "";
  dateRangeError.value = "";
  hasApiError.value = false;

  void loadShareProcesses(true); // This is a new search
}

function shouldShowTooltip(value: string | null): boolean {
  return value !== null && value.length > 30;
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

function resetFilters() {
  search.value = "";
  selectedUser.value = null;
  selectedTarget.value = null;
  selectedStatus.value = null;
  startDate.value = "";
  endDate.value = "";
  startDateError.value = "";
  endDateError.value = "";
  dateRangeError.value = "";
  hasApiError.value = false;
  storedFilters.value = null;
  nextPageUrl.value = null;
  resetAndLoadShareProcesses();
}

function onVirtualScroll(event: { to: number }) {
  // Don't trigger virtual scroll if there's an API error
  if (hasApiError.value || !nextPageUrl.value) {
    return;
  }

  const threshold = 10;
  if (event.to >= rows.value.length - threshold) {
    void loadShareProcesses(false); // This is a virtual scroll, not a new search
  }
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
    resetAndLoadShareProcesses();
  }
}

function mapRequestedUsersToUserShares(requestedUsers: RequestUserPermissionsWithName[] | null | undefined) {
  if (!requestedUsers) {
    return [];
  }
  return requestedUsers.map((u) => ({
    id: u.userId,
    username: u.username,
    email: u.email,
    canWrite: u.canWrite,
    partial: u.partial,
  }));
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
    loading-label="Loading share processes..."
    no-data-label="No share processes found"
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
          v-if="!disableUserFilter"
          v-model="selectedUser"
          label="Filter by creator"
          :options="users"
          option-label="email"
          option-value="email"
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
          v-model="selectedTarget"
          label="Target type"
          :options="targetTypeOptions"
          option-label="label"
          option-value="value"
          emit-value
          map-options
          dense
          filled
          clearable
          class="input"
        />

        <q-select
          v-model="selectedStatus"
          label="Status"
          :options="statusOptions"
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

        <my-q-btn
          label="Search"
          color="primary"
          icon="search"
          class="bottom-margin"
          @click="resetAndLoadShareProcesses"
        />
        <my-q-btn label="Reset" color="secondary" icon="refresh" class="bottom-margin" @click="resetFilters" />
      </div>
    </template>

    <template #body="props">
      <q-tr :props="props">
        <q-td v-for="col in props.cols" :key="col.name" :props="props">
          <template v-if="col.name === 'processedItems' || col.name === 'failedItems'">
            <template v-if="props.row.totalItems !== null"> {{ col.value }}/{{ props.row.totalItems }} </template>
            <template v-else>-</template>
          </template>

          <template v-else-if="col.name === 'metadata'">
            <div class="truncated-cell">
              <span class="truncated-text">{{ props.row.metadata }}</span>
              <q-tooltip v-if="shouldShowTooltip(props.row.metadata)">
                {{ props.row.metadata }}
              </q-tooltip>
            </div>
          </template>

          <template v-else-if="col.name === 'cascade'">
            <q-icon v-if="props.row.cascade" name="check" color="positive" />
            <q-icon v-else name="close" color="negative" />
          </template>

          <template v-else-if="col.name === 'requestedPermissions'">
            <PermissionsAccess
              :groups="props.row.requestedGroups"
              :users="mapRequestedUsersToUserShares(props.row.requestedUsers)"
            />
          </template>

          <template v-else-if="col.name === 'created'">
            <DateWithInfo :date="props.row.createdAt" :user="props.row.createdBy" />
          </template>

          <template v-else>{{ col.value }}</template>
        </q-td>
      </q-tr>
    </template>
  </q-table>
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
