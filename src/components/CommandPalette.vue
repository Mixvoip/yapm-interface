<script setup lang="ts">
import { handleGenericAxiosError } from "src/functions/handle-generic-axios-error";
import FolderService from "src/services/FolderService";
import PasswordService from "src/services/PasswordService";
import type { FolderForSearch } from "src/types/Folder/FolderForSearch";
import type { PasswordForSearch } from "src/types/Password/PasswordForSearch";
import type { SearchRequest } from "src/types/Requests/SearchRequest";
import { useVaultStore } from "stores/vault-store";
import { computed, nextTick, onMounted, onUnmounted, ref } from "vue";
import { useRoute, useRouter } from "vue-router";

/* ============ PROPS ============ */
const props = withDefaults(defineProps<{ initialSearch?: string }>(), { initialSearch: "" });

const isOpen = defineModel<boolean>({ required: true });

/* ========= LOCAL SCOPE ========= */
const $route = useRoute();
const $router = useRouter();
const { getVault } = useVaultStore();
const limit = 50;

/* ============= REFS ============ */
const search = ref("");
const allVaults = ref(false);
const isPasswordsLoading = ref(false);
const isFoldersLoading = ref(false);
const passwordResults = ref<PasswordForSearch[]>([]);
const folderResults = ref<FolderForSearch[]>([]);
const selectedPasswordIndex = ref(0);
const selectedFolderIndex = ref(0);
const activeTab = ref<"passwords" | "folders">("passwords");
const passwordScroll = ref<HTMLElement | null>(null);
const folderScroll = ref<HTMLElement | null>(null);

// Pagination state
const hasPasswordsApiError = ref(false);
const hasFoldersApiError = ref(false);
const passwordsNextPageUrl = ref<string | null>(null);
const foldersNextPageUrl = ref<string | null>(null);

/* ============ COMPUTED ============ */
const currentVaultId = computed(() => {
  if (typeof $route.params.vaultId === "string") {
    return $route.params.vaultId;
  }
  return null;
});

const canSearchCurrentVault = computed(() => {
  return currentVaultId.value !== null;
});

const currentVaultName = computed(() => {
  if (currentVaultId.value) {
    const vault = getVault(currentVaultId.value);
    return vault?.name ?? "current vault";
  }
  return "current vault";
});

const currentVaultIcon = computed(() => {
  if (currentVaultId.value) {
    const vault = getVault(currentVaultId.value);
    return vault?.iconName ?? "folder";
  }

  return "folder";
});

const currentResults = computed(() => {
  return activeTab.value === "passwords" ? passwordResults.value : folderResults.value;
});

const isCurrentTabLoading = computed(() => {
  return activeTab.value === "passwords" ? isPasswordsLoading.value : isFoldersLoading.value;
});

const hasCurrentTabError = computed(() => {
  return activeTab.value === "passwords" ? hasPasswordsApiError.value : hasFoldersApiError.value;
});

const currentNextPageUrl = computed(() => {
  return activeTab.value === "passwords" ? passwordsNextPageUrl.value : foldersNextPageUrl.value;
});

const selectedIndex = computed({
  get() {
    return activeTab.value === "passwords" ? selectedPasswordIndex.value : selectedFolderIndex.value;
  },
  set(val: number) {
    if (activeTab.value === "passwords") {
      selectedPasswordIndex.value = val;
    } else {
      selectedFolderIndex.value = val;
    }
  },
});

/* ============ HOOKS ============ */
onMounted(() => {
  window.addEventListener("keydown", handleGlobalKeyboard);
  if (props.initialSearch !== "") {
    void triggerExternalSearch();
  }
});

onUnmounted(() => {
  window.removeEventListener("keydown", handleGlobalKeyboard);
});

/* ============ METHODS ============ */

function onDialogHide() {
  // Reset state when closing
  search.value = "";
  passwordResults.value = [];
  folderResults.value = [];
  selectedIndex.value = 0;
  hasPasswordsApiError.value = false;
  hasFoldersApiError.value = false;
  passwordsNextPageUrl.value = null;
  foldersNextPageUrl.value = null;
  allVaults.value = false;
}

async function triggerExternalSearch() {
  allVaults.value = true;
  search.value = props.initialSearch;

  await nextTick();
  isOpen.value = true;
  void performSearch(true);
}

function handleGlobalKeyboard(event: KeyboardEvent) {
  // Open with Ctrl+K or Cmd+K (but not when typing in other inputs)
  if ((event.ctrlKey || event.metaKey) && event.key === "k") {
    const target = event.target as HTMLElement;
    // Don't trigger if user is typing in another input/textarea
    if (target.tagName === "INPUT" || target.tagName === "TEXTAREA") {
      return;
    }
    event.preventDefault();
    isOpen.value = true;
  }

  // Cycle tabs when the palette is open
  if (isOpen.value && event.key === "Tab") {
    event.preventDefault();
    if (activeTab.value === "passwords") {
      onTabChange("folders");
    } else {
      onTabChange("passwords");
    }
  }

  if (isOpen.value && event.key === "a" && event.altKey) {
    event.preventDefault();
    toggleVaultFilter();
  }
}

function handleModalKeyboard(event: KeyboardEvent) {
  // Escape handled by q-dialog

  if (currentResults.value.length === 0) {
    return;
  }

  switch (event.key) {
    case "ArrowDown":
      event.preventDefault();
      selectedIndex.value = Math.min(selectedIndex.value + 1, currentResults.value.length - 1);
      scrollToSelected();
      break;
    case "ArrowUp":
      event.preventDefault();
      selectedIndex.value = Math.max(selectedIndex.value - 1, 0);
      scrollToSelected();
      break;
    case "Enter":
      event.preventDefault();
      if (currentResults.value[selectedIndex.value] !== undefined) {
        if (activeTab.value === "passwords") {
          selectPassword(currentResults.value[selectedIndex.value]! as PasswordForSearch);
        } else {
          selectFolder(currentResults.value[selectedIndex.value]! as FolderForSearch);
        }
      }
      break;
  }
}

function scrollToSelected() {
  void nextTick(() => {
    const container = activeTab.value === "passwords" ? passwordScroll.value : folderScroll.value;
    if (container === null) {
      return;
    }

    const element = container.querySelector(`[data-result-index="${selectedIndex.value}"]`);
    if (element === null) {
      return;
    }

    element.scrollIntoView({ block: "nearest", behavior: "smooth" });
  });
}

function isValidSearch() {
  return search.value.trim().length > 0;
}

function performSearch(isNewSearch = false) {
  if (!isValidSearch()) {
    passwordResults.value = [];
    folderResults.value = [];
    return;
  }

  if (isNewSearch) {
    hasPasswordsApiError.value = false;
    hasFoldersApiError.value = false;
    passwordsNextPageUrl.value = null;
    foldersNextPageUrl.value = null;
    selectedIndex.value = 0;

    if (activeTab.value === "passwords") {
      void searchPasswords(isNewSearch);
    } else {
      void searchFolders(isNewSearch);
    }

    return;
  }

  if (isCurrentTabLoading.value || (hasCurrentTabError.value && !isNewSearch) || !currentNextPageUrl.value) {
    return;
  }

  if (activeTab.value === "passwords") {
    void searchPasswords(isNewSearch);
  } else {
    void searchFolders(isNewSearch);
  }
}
async function searchPasswords(isNewSearch: boolean) {
  if (isPasswordsLoading.value || hasPasswordsApiError.value) {
    return;
  }

  isPasswordsLoading.value = true;

  try {
    let response;

    if (isNewSearch || !passwordsNextPageUrl.value) {
      const searchRequest: SearchRequest = {
        search: search.value,
        vaultId: allVaults.value ? "" : (currentVaultId.value ?? undefined),
        page: 1,
        limit: limit,
      };
      response = await PasswordService.searchPasswords(searchRequest);
    } else {
      response = await PasswordService.searchPasswordsFromUrl(passwordsNextPageUrl.value);
    }

    const data = response.data.data;
    const pagination = response.data.pagination;

    passwordsNextPageUrl.value = pagination?.next || null;

    if (isNewSearch) {
      passwordResults.value = data;
    } else {
      passwordResults.value.push(...data);
    }

    hasPasswordsApiError.value = false;
  } catch (err) {
    hasPasswordsApiError.value = true;
    handleGenericAxiosError(err);
  } finally {
    isPasswordsLoading.value = false;
  }
}

async function searchFolders(isNewSearch: boolean) {
  if (isFoldersLoading.value || hasFoldersApiError.value) {
    return;
  }

  isFoldersLoading.value = true;

  try {
    let response;

    if (isNewSearch || !foldersNextPageUrl.value) {
      const searchRequest = {
        search: search.value,
        vaultId: allVaults.value ? "" : (currentVaultId.value ?? undefined),
        page: 1,
        limit: limit,
      };
      response = await FolderService.searchFolders(searchRequest);
    } else {
      response = await FolderService.searchFoldersFromUrl(foldersNextPageUrl.value);
    }

    const data = response.data.data;
    const pagination = response.data.pagination;

    foldersNextPageUrl.value = pagination?.next || null;

    if (isNewSearch) {
      folderResults.value = data;
    } else {
      folderResults.value.push(...data);
    }

    hasFoldersApiError.value = false;
  } catch (err) {
    hasFoldersApiError.value = true;
    handleGenericAxiosError(err);
  } finally {
    isFoldersLoading.value = false;
  }
}

function onInputChange(value: string | number | null) {
  if (typeof value !== "string") {
    return;
  }

  search.value = value;

  if (value.trim().length === 0) {
    passwordResults.value = [];
    folderResults.value = [];
    passwordsNextPageUrl.value = null;
    foldersNextPageUrl.value = null;
    hasPasswordsApiError.value = false;
    hasFoldersApiError.value = false;
    return;
  }

  passwordResults.value = [];
  folderResults.value = [];
  passwordsNextPageUrl.value = null;
  foldersNextPageUrl.value = null;
  hasPasswordsApiError.value = false;
  hasFoldersApiError.value = false;

  performSearch(true);
}

function selectPassword(password: PasswordForSearch) {
  void $router.push(`/vault/${password.vault.id}/password/${password.id}`);
  isOpen.value = false;
}

function selectFolder(folder: FolderForSearch) {
  void $router.push(`/vault/${folder.vault.id}/folder/${folder.id}`);
  isOpen.value = false;
}

function onScroll(event: Event) {
  const target = event.target as HTMLElement;
  const threshold = 100;

  if (target.scrollHeight - target.scrollTop - target.clientHeight < threshold) {
    void performSearch(false);
  }
}

function toggleVaultFilter() {
  allVaults.value = !allVaults.value;
  if (search.value !== "") {
    void performSearch(true);
  }
}

function onTabChange(tab: "passwords" | "folders") {
  activeTab.value = tab;

  // Fetch only if the current results are empty
  if (
    (tab === "passwords" && passwordResults.value.length === 0 && isValidSearch()) ||
    (tab === "folders" && folderResults.value.length === 0 && isValidSearch())
  ) {
    void performSearch(true);
  }
}
</script>

<template>
  <q-dialog
    v-model="isOpen"
    position="top"
    transition-show="jump-down"
    transition-hide="jump-up"
    @hide="onDialogHide"
    @keydown="handleModalKeyboard"
  >
    <q-card class="command-palette">
      <div class="search-header">
        <q-icon name="search" size="sm" class="q-mr-sm text-grey-6" />
        <q-input
          :model-value="search"
          dense
          borderless
          flat
          type="text"
          placeholder="Search..."
          class="search-input"
          autofocus
          debounce="300"
          @update:model-value="onInputChange"
        />

        <q-select
          v-model="activeTab"
          :options="[
            { label: 'Passwords', value: 'passwords' },
            { label: 'Folders', value: 'folders' },
          ]"
          dense
          outlined
          options-dense
          emit-value
          map-options
          @update:model-value="onTabChange"
        />

        <q-chip
          v-if="canSearchCurrentVault"
          :outline="!allVaults"
          dense
          clickable
          size="md"
          color="primary"
          class="vault-filter-chip q-pa-md text-on-primary row items-center"
          :class="{ border: allVaults }"
          @click="toggleVaultFilter"
        >
          <q-icon :name="allVaults ? 'public' : currentVaultIcon" size="xs" class="q-mr-xs" />
          <span class="chip-text">{{ allVaults ? "All vaults" : currentVaultName }}</span>
        </q-chip>
      </div>

      <q-separator />

      <div v-show="activeTab === 'passwords'" class="results-container" ref="passwordScroll" @scroll="onScroll">
        <div v-if="search.length === 0" class="empty-state">
          <q-icon name="search" size="3rem" class="text-grey-4 q-mb-md" />
          <div class="text-grey-6 text-body2">Start typing to search passwords</div>
          <div class="text-grey-5 text-caption q-mt-xs">
            Use <kbd class="kbd-tag">↑</kbd> <kbd class="kbd-tag">↓</kbd> to navigate,
            <kbd class="kbd-tag">Enter</kbd> to select
          </div>
        </div>

        <div v-else-if="isPasswordsLoading && passwordResults.length === 0" class="empty-state">
          <q-spinner size="md" color="primary" />
          <div class="text-grey-6 text-body2 q-mt-md">Searching...</div>
        </div>

        <div v-else-if="passwordResults.length === 0 && !isPasswordsLoading" class="empty-state">
          <q-icon name="search_off" size="3rem" class="text-grey-4 q-mb-md" />
          <div class="text-grey-6 text-body2">No passwords found for "{{ search }}"</div>
        </div>

        <div v-else class="results-list">
          <div
            v-for="(result, index) in passwordResults"
            :key="result.id"
            :data-result-index="index"
            class="result-item"
            :class="{ 'result-item-selected': index === selectedIndex }"
            @click="selectPassword(result)"
            @mouseenter="selectedIndex = index"
          >
            <div class="result-main">
              <div class="result-title">{{ result.title }}</div>
              <div class="result-meta">
                <span v-if="result.externalId" class="meta-item">
                  <q-icon name="tag" size="xs" />
                  {{ result.externalId }}
                </span>
                <span v-if="result.target" class="meta-item">
                  <q-icon name="public" size="xs" />
                  {{ result.target }}
                </span>
                <span>
                  <q-icon name="folder" size="xs" />
                  {{ result.vault.name }}
                  <span v-if="result.folder">> {{ result.folder.name }}</span>
                </span>
              </div>
            </div>
            <div class="result-action">
              <kbd class="kbd-tag" v-if="index === selectedIndex">↵</kbd>
            </div>
          </div>

          <div v-if="isPasswordsLoading" class="loading-more">
            <q-spinner size="sm" />
            <span class="q-ml-sm text-grey-6 text-caption">Loading more...</span>
          </div>
        </div>
      </div>

      <!-- Folder results container -->
      <div v-show="activeTab === 'folders'" class="results-container" ref="folderScroll" @scroll="onScroll">
        <div v-if="search.length === 0" class="empty-state">
          <q-icon name="search" size="3rem" class="text-grey-4 q-mb-md" />
          <div class="text-grey-6 text-body2">Start typing to search folders</div>
          <div class="text-grey-5 text-caption q-mt-xs">
            Use <kbd class="kbd-tag">↑</kbd> <kbd class="kbd-tag">↓</kbd> to navigate,
            <kbd class="kbd-tag">Enter</kbd> to select
          </div>
        </div>

        <div v-else-if="isFoldersLoading && folderResults.length === 0" class="empty-state">
          <q-spinner size="md" color="primary" />
          <div class="text-grey-6 text-body2 q-mt-md">Searching...</div>
        </div>

        <div v-else-if="folderResults.length === 0 && !isFoldersLoading" class="empty-state">
          <q-icon name="search_off" size="3rem" class="text-grey-4 q-mb-md" />
          <div class="text-grey-6 text-body2">No folders found for "{{ search }}"</div>
        </div>

        <div v-else class="results-list">
          <div
            v-for="(result, index) in folderResults"
            :key="result.id"
            :data-result-index="index"
            class="result-item"
            :class="{ 'result-item-selected': index === selectedIndex }"
            @click="selectFolder(result)"
            @mouseenter="selectedIndex = index"
          >
            <div class="result-main">
              <div class="result-title">{{ result.name }}</div>
              <div class="result-meta">
                <span v-if="result.externalId" class="meta-item">
                  <q-icon name="tag" size="xs" />
                  {{ result.externalId }}
                </span>
                <span>
                  <q-icon :name="result.iconName" size="xs" />
                  {{ result.vault.name }}
                  <span v-if="result.folder">> {{ result.folder.name }}</span>
                </span>
              </div>
            </div>
            <div class="result-action">
              <kbd class="kbd-tag" v-if="index === selectedIndex">↵</kbd>
            </div>
          </div>

          <div v-if="isFoldersLoading" class="loading-more">
            <q-spinner size="sm" />
            <span class="q-ml-sm text-grey-6 text-caption">Loading more...</span>
          </div>
        </div>
      </div>

      <!-- Footer hints -->
      <q-separator />
      <div class="search-footer">
        <div class="footer-hints">
          <span class="hint-item"> <kbd class="kbd-tag">↑↓</kbd> Navigate </span>
          <span class="hint-item"> <kbd class="kbd-tag">Enter</kbd> Select </span>
          <span class="hint-item"> <kbd class="kbd-tag">ESC</kbd> Close </span>
          <span class="hint-item"> <kbd class="kbd-tag">Tab</kbd> Switch source </span>
          <span v-if="canSearchCurrentVault" class="hint-item">
            <kbd class="kbd-tag">Alt + A</kbd> Toggle all vaults
          </span>
        </div>
      </div>
    </q-card>
  </q-dialog>
</template>

<style scoped lang="scss">
.q-select {
  width: 140px;
}

.q-chip {
  width: 120px;
  &.border {
    border: 1px solid var(--q-primary);
  }
  .chip-text {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}
.command-palette {
  width: 640px;
  max-width: 90vw;
  margin-top: 10vh;
  border-radius: 12px;
  box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
}

.search-header {
  display: flex;
  align-items: center;
  padding: 16px;
  gap: 8px;
}

.search-input {
  flex: 1;
  border: none;
  outline: none;
  font-size: 16px;
  background: transparent;

  &::placeholder {
    color: #9e9e9e;
  }
}

.kbd-hint {
  background: rgba(0, 0, 0, 0.05);
  border: 1px solid rgba(0, 0, 0, 0.12);
  border-radius: 4px;
  padding: 4px 8px;
  font-family: monospace;
  font-size: 11px;
  color: #666;
}

.results-container {
  max-height: 60vh;
  min-height: 200px;
  overflow-y: auto;
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 48px 24px;
}

.results-list {
  padding: 8px 0;
}

.result-item {
  display: flex;
  align-items: center;
  padding: 12px 16px;
  cursor: pointer;
  transition: background-color 0.15s;
  gap: 12px;

  &:hover,
  &.result-item-selected {
    background-color: rgba(33, 150, 243, 0.08);
  }

  &.result-item-selected {
    border-left: 3px solid var(--q-primary);
    padding-left: 13px;
  }
}

.result-main {
  flex: 1;
  min-width: 0;
}

.result-title {
  font-weight: 500;
  font-size: 14px;
  margin-bottom: 4px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.result-meta {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
  font-size: 12px;
  color: #666;
}

.meta-item {
  display: flex;
  align-items: center;
  gap: 4px;

  // Prevent long URLs from breaking layout
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 200px;
}

.result-action {
  flex-shrink: 0;
}

.loading-more {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
}

.search-footer {
  padding: 12px 16px;
  background: rgba(0, 0, 0, 0.02);
}

.footer-hints {
  display: flex;
  gap: 16px;
  font-size: 12px;
  color: #666;
}

.hint-item {
  display: flex;
  align-items: center;
  gap: 6px;
}

.text-on-primary {
  color: white;
}

.kbd-tag {
  background: white;
  border: 1px solid rgba(0, 0, 0, 0.12);
  border-radius: 3px;
  padding: 2px 6px;
  font-family: monospace;
  font-size: 11px;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);
  line-height: 1;
}

// Dark mode support (if using Quasar dark mode)
.body--dark {
  .command-palette {
    background: #1e1e1e;

    .search-input {
      color: #e0e0e0;

      &::placeholder {
        color: #757575;
      }
    }

    .result-item {
      &:hover,
      &.result-item-selected {
        background-color: rgba(33, 150, 243, 0.15);
      }
    }

    .kbd-hint,
    .kbd-tag {
      background: rgba(255, 255, 255, 0.05);
      border-color: rgba(255, 255, 255, 0.12);
      color: #bbb;
    }

    .search-footer {
      background: rgba(255, 255, 255, 0.02);
    }
  }
}
</style>
