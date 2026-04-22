<script setup lang="ts">
import AddButton from "components/AddButton.vue";
import { storeToRefs } from "pinia";
import type { QVirtualScroll } from "quasar";
import FolderService from "src/services/FolderService";
import PasswordService from "src/services/PasswordService";
import VaultService from "src/services/VaultService";
import { type FolderStructure, isFolderStructure } from "src/types/Folder/FolderStructure";
import type { PasswordMinimised } from "src/types/Password/PasswordMinimised";
import { useAuthStore } from "stores/auth-store";
import { useVaultStore } from "stores/vault-store";
import { nextTick, onBeforeMount, onBeforeUnmount, ref, watch } from "vue";

/* ============ PROPS ============ */

const props = defineProps<{
  vaultId: string;
  selectedFolderId?: string;
  selectedPasswordId?: string;
  hasWriteAccess: boolean;
}>();

/* ============ EMITS ============ */

const emit = defineEmits<{
  "item-selected": [{ id: string; type: "folder" | "password" }];
  "resource-created": [id: string, type: "folder" | "password"];
}>();

/* ========= LOCAL SCOPE ========= */

interface TreeItem {
  id: string;
  label: string;
  type: "folder" | "password";
  parentId: string | null;
  depth: number;
  expanded: boolean;
  hasChildren: boolean;
  iconName?: string | null;
}

const { loadVaults } = useVaultStore();
const { userId } = storeToRefs(useAuthStore());
/* ============= REFS ============ */

const flatTree = ref<TreeItem[]>([]);
const selectedId = ref<string | null>(null);
const scrollRef = ref<QVirtualScroll | null>(null);

/* ============ HOOKS ============ */
watch(
  () => props.vaultId,
  () => {
    void handleVaultReload();
  },
  { immediate: true }
);

watch(
  () => [props.selectedFolderId, props.selectedPasswordId] as const,
  ([folderId, passwordId]) => {
    void handleSelectionChange(folderId, passwordId);
  }
);

onBeforeMount(() => {
  window.addEventListener("vault:reload", handleVaultReload);
});

onBeforeUnmount(() => {
  window.removeEventListener("vault:reload", handleVaultReload);
});

/* =========== METHODS =========== */

function handleVaultReload() {
  void loadVaults(userId.value ?? "");
  void updateTree();
}

async function updateTree() {
  const response = await VaultService.getStructure(props.vaultId);
  const { folders, passwords } = response.data;

  flatTree.value = [
    ...passwords.map((p) => toTreeItem(p, "password", null, 0)),
    ...folders.map((f) => toTreeItem(f, "folder", null, 0)),
  ];

  await nextTick();
  await handleSelectionChange(props.selectedFolderId, props.selectedPasswordId);
}

async function handleSelectionChange(folderId?: string, passwordId?: string) {
  if (folderId) {
    await expandPathToFolder(folderId);
    selectedId.value = folderId;
    scrollToSelected();
  } else if (passwordId) {
    const passwordInRoot = flatTree.value.find(
      (item) => item.id === passwordId && item.type === "password" && item.parentId === null
    );

    if (passwordInRoot) {
      selectedId.value = passwordId;
      scrollToSelected();
    } else {
      await expandPathToPassword(passwordId);
      selectedId.value = passwordId;
      scrollToSelected();
    }
  }
}

function toTreeItem(
  item: FolderStructure | PasswordMinimised,
  type: "folder" | "password",
  parentId: string | null,
  depth: number
): TreeItem {
  return {
    id: item.id,
    label: isFolderStructure(item) ? item.name : item.title,
    type,
    parentId,
    depth,
    expanded: false,
    hasChildren: type === "folder",
    iconName: isFolderStructure(item) ? item.iconName : null,
  };
}

async function expandPathToPassword(passwordId: string) {
  const response = await PasswordService.getPassword(passwordId);
  const folderId = response.data.folder.id;

  if (folderId) {
    await expandPathToFolder(folderId);
  }
}

async function expandPathToFolder(folderId: string) {
  const path: string[] = [];

  let currentId: string | null = folderId;

  // Build path from folder up to root
  while (currentId) {
    const response = await FolderService.getStructure(currentId);
    const folder = response.data.folder;
    if (!folder?.id) {
      break;
    }
    path.unshift(folder.id);
    currentId = folder.parentId;
  }

  // Expand folders in path sequentially
  for (let i = 0; i < path.length; i++) {
    const folderId = path[i];
    let folderNode = flatTree.value.find((f) => f.id === folderId && f.type === "folder");

    // If the node doesn't exist yet, try expanding its parent first
    if (!folderNode && i > 0) {
      const parentId = path[i - 1];
      const parentNode = flatTree.value.find((f) => f.id === parentId && f.type === "folder");
      if (parentNode && !parentNode.expanded) {
        await toggleFolder(parentNode);
      }
      folderNode = flatTree.value.find((f) => f.id === folderId && f.type === "folder");
    }

    if (folderNode && !folderNode.expanded) {
      await toggleFolder(folderNode);
    }
  }
}

function findIndex(id: string): number {
  return flatTree.value.findIndex((n) => n.id === id);
}

function scrollToSelected() {
  if (selectedId.value === null) {
    return;
  }

  const idx = findIndex(selectedId.value);
  if (idx !== -1 && scrollRef.value) {
    scrollRef.value.scrollTo(idx, "center");
  }
}

async function toggleFolder(item: TreeItem) {
  if (item.expanded) {
    return;
  }

  // Auto-close sibling folders before expanding this one
  closeSiblingFolders(item);

  const alreadyLoaded = flatTree.value.some((n) => n.parentId === item.id);
  if (alreadyLoaded) {
    item.expanded = true;
    autoExpand(item);
    return;
  }

  const idx = findIndex(item.id);
  const response = await FolderService.getStructure(item.id);
  const { folders, passwords } = response.data;

  const childItems: TreeItem[] = [
    ...folders.map((f) => toTreeItem(f, "folder", item.id, item.depth + 1)),
    ...passwords.map((p) => toTreeItem(p, "password", item.id, item.depth + 1)),
  ];

  const existingIds = new Set(flatTree.value.map((n) => n.id));
  const uniqueChildren = childItems.filter((n) => !existingIds.has(n.id));

  flatTree.value.splice(idx + 1, 0, ...uniqueChildren);

  item.expanded = true;
  autoExpand(item);
}

// New helper function to close sibling folders
function closeSiblingFolders(item: TreeItem) {
  // Find all folders that are siblings to the current item
  const siblings = flatTree.value.filter(
    (node) =>
      node.type === "folder" &&
      node.id !== item.id &&
      node.parentId === item.parentId &&
      node.depth === item.depth &&
      node.expanded
  );

  // Collapse all expanded sibling folders
  siblings.forEach((sibling) => {
    collapse(sibling);
  });
}

function autoExpand(parentItem: TreeItem) {
  const children = flatTree.value.filter((n) => n.parentId === parentItem.id);

  // Only auto-expand if there's exactly one child and it's a folder
  if (children.length === 1) {
    if (children[0]!.type === "folder") {
      void toggleFolder(children[0]!);
    }
  }
}

function collapse(item: TreeItem) {
  const idx = findIndex(item.id);
  const toRemoveIds: Set<string> = new Set();

  for (let i = idx + 1; i < flatTree.value.length; i++) {
    const node = flatTree.value[i];

    if (node === undefined) {
      return;
    }

    if (node.depth <= item.depth) {
      break;
    }
    toRemoveIds.add(node.id);
  }

  flatTree.value = flatTree.value.filter((n) => !toRemoveIds.has(n.id));
  item.expanded = false;
}

function onClick(item: TreeItem) {
  selectedId.value = item.id;

  if (item.type === "folder") {
    void toggleFolder(item);
  }

  emit("item-selected", { id: item.id, type: item.type });
}

function onResourceCreated(id: string, type: "folder" | "password") {
  emit("resource-created", id, type);

  // Update selection immediately for newly created items
  selectedId.value = id;

  // Trigger a tree update to ensure the new item is visible
  setTimeout(() => {
    void updateTree();
  }, 100);
}
</script>

<template>
  <div class="folder-tree">
    <q-virtual-scroll ref="scrollRef" class="scroll" :items="flatTree" separator :item-size="36" v-slot="{ item }">
      <div
        class="tree-row"
        :class="{ 'selected-row': selectedId === item.id }"
        :style="{ paddingLeft: `${item.depth * 20 + 8}px` }"
        @click="onClick(item)"
      >
        <q-icon
          v-if="item.type === 'folder' && item.expanded && item.iconName === 'folder'"
          name="folder_open"
          size="sm"
          class="q-mr-sm"
        />
        <q-icon v-else-if="item.type === 'folder'" :name="item.iconName" size="sm" class="q-mr-sm" />
        <q-icon v-else name="vpn_key" size="sm" class="q-mr-sm" />
        <span class="tree-label">
          {{ item.label }}
        </span>
      </div>
    </q-virtual-scroll>

    <div class="add-button">
      <AddButton
        v-if="hasWriteAccess"
        :vault-id="vaultId"
        direction="up"
        color="secondary"
        label="Add to root"
        @resource-created="onResourceCreated"
      />
    </div>
  </div>
</template>

<style scoped lang="scss">
.folder-tree {
  border-right: 1px solid rgba(0, 0, 0, 0.12);
  height: 100vh;
  overflow: hidden;
  position: relative;

  .scroll {
    height: 100%;
    overflow: auto;

    .tree-row {
      display: flex;
      align-items: center;
      height: 36px;
      cursor: pointer;
      user-select: none;
      padding: 0 8px;
      transition: background-color 0.2s ease;

      .tree-label {
        flex: 1;
        overflow: hidden;
        white-space: nowrap;
        text-overflow: ellipsis;
      }

      &.selected-row {
        color: #fff;
        background-color: $primary;
      }

      &:last-child {
        margin-bottom: 50px;
      }
    }
  }

  .add-button {
    position: absolute;
    bottom: 10px;
    right: 20px;
  }
}

@media (prefers-color-scheme: dark) {
  .folder-tree {
    border-right-color: rgba(255, 255, 255, 0.28);
    background: $dark;

    .scroll .tree-row.selected-row {
      background-color: $dark-primary;
    }
  }
}
</style>
