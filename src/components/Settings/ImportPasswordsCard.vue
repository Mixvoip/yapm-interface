<script setup lang="ts">
import { Notify, type QTableColumn } from "quasar";
import { handleGenericAxiosError } from "src/functions/handle-generic-axios-error";
import { type CsvParseError, parseCsvPasswords } from "src/functions/parse-csv-passwords";
import PasswordService from "src/services/PasswordService";
import type { CsvPasswordRow } from "src/types/Password/CsvPasswordRow";
import type { ImportPasswordItemRequest } from "src/types/Requests/Password/ImportPasswordItemRequest";
import type { ImportPasswordsResponse } from "src/types/Responses/Password/ImportPasswordsResponse";
import { encryptionService } from "src/utils/encryption";
import { NOTIFICATION_POSITION } from "src/utils/notification-defaults";
import { computed, ref } from "vue";

/* ============ PROPS ============ */

/* ============ EMITS ============ */

/* ========= LOCAL SCOPE ========= */

type ViewState = "upload" | "preview" | "results";

const CSV_TEMPLATE = "title,username,password,target,external_id,location,vault_id,folder_id\n";

/* ============= REFS ============ */

const state = ref<ViewState>("upload");
const file = ref<File | null>(null);
const loading = ref(false);
const parsedRows = ref<CsvPasswordRow[]>([]);
const parseErrors = ref<CsvParseError[]>([]);
const importResults = ref<ImportPasswordsResponse | null>(null);

/* ============ HOOKS ============ */

/* =========== METHODS =========== */

function downloadTemplate() {
  const blob = new Blob([CSV_TEMPLATE], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "yapm-import-template.csv";
  a.click();
  URL.revokeObjectURL(url);
}

async function parseFile() {
  if (!file.value) return;

  loading.value = true;

  try {
    const text = await file.value.text();
    const result = parseCsvPasswords(text);
    parsedRows.value = result.rows;
    parseErrors.value = result.errors;
    state.value = "preview";
  } catch {
    Notify.create({
      type: "negative",
      message: "Failed to read the CSV file.",
      position: NOTIFICATION_POSITION,
    });
  } finally {
    loading.value = false;
  }
}

async function submitImport() {
  if (parsedRows.value.length === 0) return;

  loading.value = true;

  try {
    const items: ImportPasswordItemRequest[] = [];

    for (const row of parsedRows.value) {
      const encryptedPassword = await encryptionService.encryptForServer(row.password);

      let encryptedUsername = null;
      if (row.username) {
        encryptedUsername = await encryptionService.encryptForServer(row.username);
      }

      items.push({
        title: row.title,
        encryptedPassword,
        encryptedUsername,
        target: row.target || null,
        externalId: row.externalId || null,
        location: row.location || null,
        vaultId: row.vaultId,
        folderId: row.folderId || null,
      });
    }

    const response = await PasswordService.importPasswords({ items });
    importResults.value = response.data;
    state.value = "results";

    if (response.data.successCount > 0) {
      window.dispatchEvent(new CustomEvent("vault:reload"));
    }
  } catch (err) {
    handleGenericAxiosError(err);
  } finally {
    loading.value = false;
  }
}

function reset() {
  state.value = "upload";
  file.value = null;
  parsedRows.value = [];
  parseErrors.value = [];
  importResults.value = null;
  resultFilter.value = "all";
}

const previewColumns: QTableColumn[] = [
  {
    name: "row",
    label: "#",
    field: "rowIndex",
    format: (val: number) => String(val + 1),
    align: "left",
  },
  { name: "title", label: "Title", field: "title", align: "left" },
  { name: "username", label: "Username", field: "username", align: "left" },
  {
    name: "password",
    label: "Password",
    field: () => "••••••",
    align: "left",
  },
  { name: "target", label: "Target", field: "target", align: "left" },
  { name: "externalId", label: "External ID", field: "externalId", align: "left" },
  { name: "location", label: "Location", field: "location", align: "left" },
  { name: "vaultId", label: "Vault ID", field: "vaultId", align: "left" },
  { name: "folderId", label: "Folder ID", field: "folderId", align: "left" },
];

const resultColumns: QTableColumn[] = [
  {
    name: "row",
    label: "#",
    field: "row",
    format: (val: number) => String(val + 1),
    align: "left",
  },
  {
    name: "title",
    label: "Title",
    field: (row: { row: number }) => parsedRows.value[row.row]?.title ?? "-",
    align: "left",
  },
  { name: "status", label: "Status", field: "success", align: "left" },
  { name: "error", label: "Error", field: "error", align: "left" },
];

const indexedRows = computed(() => parsedRows.value.map((row, i) => ({ ...row, rowIndex: i })));
const validRowCount = computed(() => parsedRows.value.length);
const resultFilter = ref<"all" | "success" | "failed">("all");
const filteredResults = computed(() => {
  if (!importResults.value) return [];
  if (resultFilter.value === "success") {
    return importResults.value.results.filter((r) => r.success);
  }
  if (resultFilter.value === "failed") {
    return importResults.value.results.filter((r) => !r.success);
  }
  return importResults.value.results;
});
</script>

<template>
  <my-q-card flat>
    <q-card-section>
      <div class="text-h6 q-mb-sm">Import Passwords</div>
      <div class="text-caption text-grey-7">
        Import passwords from a CSV file (maximum 100 rows). Passwords will be encrypted client-side before
        transmission. Groups are inherited from the target folder or vault.
      </div>
    </q-card-section>

    <!-- Upload State -->
    <q-card-section v-if="state === 'upload'" class="q-pt-none">
      <div class="q-mb-md">
        <my-q-btn label="Download Template" icon="download" flat color="primary" @click="downloadTemplate" />
      </div>

      <q-file v-model="file" label="Select CSV file" accept=".csv" filled class="q-mb-md">
        <template #prepend>
          <q-icon name="attach_file" />
        </template>
      </q-file>

      <my-q-btn label="Parse CSV" color="primary" :loading="loading" :disable="!file" @click="parseFile" />
    </q-card-section>

    <!-- Preview State -->
    <q-card-section v-if="state === 'preview'" class="q-pt-none">
      <q-expansion-item
        v-if="parseErrors.length > 0"
        icon="error"
        :label="parseErrors.length === 1 ? 'Error' : `Errors (${parseErrors.length})`"
        header-class="text-negative"
        class="q-mb-md"
      >
        <q-list dense separator>
          <q-item v-for="error in parseErrors" :key="error.row">
            <q-item-section>
              <q-item-label class="text-negative text-caption"> Row {{ error.row }}: {{ error.message }} </q-item-label>
            </q-item-section>
          </q-item>
        </q-list>
      </q-expansion-item>

      <q-table
        v-if="parsedRows.length > 0"
        :title="`Ready to import (${validRowCount})`"
        :rows="indexedRows"
        :columns="previewColumns"
        row-key="rowIndex"
        flat
        bordered
        hide-pagination
        :rows-per-page-options="[0]"
        table-class="q-table-sticky-headers"
        table-style="max-height: 50vh"
        no-data-label="No valid rows found"
        class="q-mb-md"
      />

      <div v-if="parsedRows.length === 0" class="q-mb-md text-grey-7">No valid rows found. Check the errors above.</div>

      <div class="row q-gutter-sm">
        <my-q-btn
          label="Import"
          color="primary"
          :loading="loading"
          :disable="validRowCount === 0"
          @click="submitImport"
        />
        <my-q-btn label="Cancel" flat color="grey" @click="reset" />
      </div>
    </q-card-section>

    <!-- Results State -->
    <q-card-section v-if="state === 'results'" class="q-pt-none">
      <div class="q-mb-md">
        <q-chip
          v-if="importResults && importResults.successCount > 0"
          clickable
          :outline="resultFilter !== 'success'"
          color="positive"
          text-color="white"
          icon="check_circle"
          @click="resultFilter = resultFilter === 'success' ? 'all' : 'success'"
        >
          {{ importResults.successCount }} imported
        </q-chip>
        <q-chip
          v-if="importResults && importResults.failureCount > 0"
          clickable
          :outline="resultFilter !== 'failed'"
          color="negative"
          text-color="white"
          icon="error"
          @click="resultFilter = resultFilter === 'failed' ? 'all' : 'failed'"
        >
          {{ importResults.failureCount }} failed
        </q-chip>
      </div>

      <q-table
        v-if="importResults"
        :rows="filteredResults"
        :columns="resultColumns"
        row-key="row"
        flat
        bordered
        hide-pagination
        :rows-per-page-options="[0]"
        table-class="q-table-sticky-headers"
        table-style="max-height: 50vh"
        no-data-label="No results"
        class="q-mb-md"
      >
        <template #body-cell-status="props">
          <q-td :props="props">
            <q-icon
              :name="props.row.success ? 'check_circle' : 'cancel'"
              :color="props.row.success ? 'positive' : 'negative'"
              size="sm"
            />
          </q-td>
        </template>
      </q-table>

      <my-q-btn label="Import More" flat color="primary" @click="reset" />
    </q-card-section>
  </my-q-card>
</template>
