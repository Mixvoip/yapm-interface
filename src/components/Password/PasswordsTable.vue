<script setup lang="ts">
import QuickCopyDropdown from "components/Password/QuickCopyDropdown.vue";
import PermissionsAccess from "components/Permissions/PermissionsAccess.vue";
import type { QTableColumn } from "quasar";
import { handleGenericAxiosError } from "src/functions/handle-generic-axios-error";
import FolderService from "src/services/FolderService";
import { useVaultStore } from "src/stores/vault-store";
import type { PasswordWithGroups } from "src/types/Password/PasswordWithGroups";
import { computed, ref, watchEffect } from "vue";

/* ============ PROPS ============ */

const { folderId, vaultId } = defineProps<{
  folderId: string;
  vaultId: string;
}>();

/* ============ EMITS ============ */

/* ========= LOCAL SCOPE ========= */
type ProcessedDescription = {
  plainText: string;
  decoded: string;
  hasContent: boolean;
};

const { getVault } = useVaultStore();

const allColumns: QTableColumn<PasswordWithGroups>[] = [
  {
    name: "target",
    label: "",
    field: "target",
    align: "left",
  },
  {
    name: "title",
    label: "Title",
    field: "title",
    align: "left",
  },
  {
    name: "description",
    label: "Description",
    field: "description",
    align: "left",
  },
  {
    name: "location",
    label: "Location",
    field: "location",
    align: "left",
  },
  {
    name: "permissions",
    label: "Permissions",
    field: "groups",
    align: "left",
  },
  {
    name: "copy",
    label: "",
    field: "id",
    align: "right",
  },
];

const columns = computed(() => {
  if (getVault(vaultId)?.private) {
    return allColumns.filter((col) => col.name !== "permissions");
  }
  return allColumns;
});

/* ============= REFS ============ */

const passwords = ref<PasswordWithGroups[]>([]);
const isLoading = ref(false);

/* ============ HOOKS ============ */

watchEffect(() => {
  void loadPasswords();
});
/* =========== METHODS =========== */
async function loadPasswords() {
  isLoading.value = true;
  passwords.value = [];

  try {
    const response = await FolderService.getPasswords(folderId);
    passwords.value = response.data;
  } catch (err) {
    handleGenericAxiosError(err);
  } finally {
    isLoading.value = false;
  }
}

function formatGenericValue(value: string | null): string {
  if (value === null) {
    return "-";
  }
  return value;
}

function decodeHtmlEntities(text: string): string {
  // Create a temporary div element to decode HTML entities
  const textarea = document.createElement("textarea");
  textarea.innerHTML = text;
  return textarea.value;
}

function stripHtmlTags(html: string): string {
  // Create a temporary div to strip HTML tags
  const div = document.createElement("div");
  div.innerHTML = html;

  if (div.textContent !== null) {
    return div.textContent;
  }

  return div.innerText;
}

function processDescription(description: string | null): ProcessedDescription {
  if (description === null) {
    return { plainText: "-", decoded: "", hasContent: false };
  }

  // First decode the HTML entities (like \u003C to < and \u0026 to &)
  const decoded = decodeHtmlEntities(description);

  // Strip HTML tags for the truncated version
  const plainText = stripHtmlTags(decoded);

  return {
    plainText,
    decoded,
    hasContent: plainText.trim().length > 0,
  };
}

function shouldShowTooltip(value: string | null): boolean {
  return value !== null && value.length > 30;
}
</script>

<template>
  <q-table
    title="Passwords"
    :rows="passwords"
    :columns="columns"
    row-key="id"
    flat
    bordered
    hide-pagination
    :rows-per-page-options="[0]"
    table-class="q-table-sticky-headers"
    table-style="max-height: 400px"
    :loading="isLoading"
    loading-label="Loading passwords..."
    no-data-label="No passwords found"
  >
    <template #header="props">
      <q-tr>
        <q-th v-for="col in props.cols" :key="col.name" :props="props" :auto-width="col.name === 'target'">
          {{ col.label }}
        </q-th>
      </q-tr>
    </template>
    <template #body="props">
      <q-tr :props="props">
        <q-td v-for="col in props.cols" :key="col.name" :props="props">
          <template v-if="col.name === 'copy'">
            <QuickCopyDropdown
              :password-id="props.row.id"
              :password-title="props.row.title"
              :has-totp="props.row.hasTotp === true"
              :totp-period="props.row.totpPeriod"
            />
          </template>
          <template v-else-if="col.name === 'title'">
            <router-link :to="`/vault/${vaultId}/password/${props.row.id}`" class="accented-link">
              {{ col.value }}
            </router-link>
          </template>
          <template v-else-if="col.name === 'target'">
            <a v-if="formatGenericValue(col.value) !== '-'" :href="col.value" target="_blank" class="text-primary">
              <q-icon name="open_in_new" size="sm" />
            </a>
            <q-icon
              v-else
              name="open_in_new"
              :color="$q.dark.isActive ? 'grey-9' : 'grey-4'"
              size="sm"
              class="disable-icon"
            >
              <q-tooltip>No link set</q-tooltip>
            </q-icon>
          </template>

          <template v-else-if="col.name === 'description'">
            <div class="truncated-cell">
              <span class="truncated-text">
                {{ processDescription(col.value).plainText }}
              </span>
              <q-tooltip
                v-if="processDescription(col.value).hasContent"
                anchor="top middle"
                self="bottom middle"
                :offset="[0, 10]"
                max-width="400px"
              >
                <div v-html="processDescription(col.value).decoded"></div>
              </q-tooltip>
            </div>
          </template>

          <template v-else-if="col.name === 'permissions'">
            <PermissionsAccess :groups="props.row.groups" :users="props.row.users" />
          </template>

          <template v-else>
            <div class="truncated-cell">
              <span class="truncated-text">{{ formatGenericValue(col.value) }}</span>
              <q-tooltip v-if="shouldShowTooltip(col.value)" anchor="top middle" self="bottom middle" :offset="[0, 10]">
                {{ col.value }}
              </q-tooltip>
            </div>
          </template>
        </q-td>
      </q-tr>
    </template>
  </q-table>
</template>

<style scoped lang="scss">
.truncated-cell {
  max-width: 300px;
  position: relative;
}

.truncated-text {
  display: block;
  width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.disable-icon {
  cursor: not-allowed;
}
</style>
