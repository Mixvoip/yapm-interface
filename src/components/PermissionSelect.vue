<script setup lang="ts">
import { handleGenericAxiosError } from "src/functions/handle-generic-axios-error";
import GroupService from "src/services/GroupService";
import UserService from "src/services/UserService";
import type { GroupMinimised } from "src/types/Group/GroupMinimised";
import { hasPartial } from "src/types/Requests/Group/guards";
import type { RequestGroupPermission } from "src/types/Requests/Group/RequestGroupPermission";
import { hasUserPartial } from "src/types/Requests/User/guards";
import type { RequestUserPermission } from "src/types/Requests/User/RequestUserPermission";
import type { UserMinimised } from "src/types/User/UserMinimised";
import { PermissionHandler } from "src/utils/permission-handler";
import { computed, onMounted, ref, toRaw } from "vue";

/* ============ PROPS ============ */

const groupsModel = defineModel<RequestGroupPermission[]>("groups", { required: true });
const usersModel = defineModel<RequestUserPermission[]>("users", { default: () => [] });

const props = withDefaults(
  defineProps<{
    loading?: boolean;
    requireAtLeastOneGroupOrUser?: boolean;
    requireAtLeastOneWrite?: boolean;
    requireAtLeastTwoUsersIfNoGroups?: boolean;
    entityType?: "password" | "folder" | "vault";
    inline?: boolean;
  }>(),
  {
    loading: false,
    requireAtLeastOneGroupOrUser: false,
    requireAtLeastOneWrite: false,
    requireAtLeastTwoUsersIfNoGroups: false,
    entityType: "password",
    inline: false,
  }
);

/* ========= LOCAL SCOPE ========= */

const filteredGroups = computed(() => {
  let result = groups.value;

  if (showSelectedGroupsOnly.value) {
    const selectedIds = new Set(groupsModel.value.map((g) => g.groupId));
    result = result.filter((g) => selectedIds.has(g.id));
  }

  if (groupSearch.value) {
    const needle = groupSearch.value.toLowerCase();
    result = result.filter((g) => g.name.toLowerCase().includes(needle));
  }

  return result;
});

const filteredUsers = computed(() => {
  let result = users.value;

  if (showSelectedUsersOnly.value) {
    const selectedIds = new Set(usersModel.value.map((u) => u.userId));
    result = result.filter((u) => selectedIds.has(u.id));
  }

  if (userSearch.value) {
    const needle = userSearch.value.toLowerCase();
    result = result.filter((u) => u.username.toLowerCase().includes(needle) || u.email.toLowerCase().includes(needle));
  }

  return result;
});

const isLoading = computed(() => {
  return props.loading || internalLoading.value;
});

const validationError = computed(() => {
  const hasAnyGroupOrUser = groupsModel.value.length > 0 || usersModel.value.length > 0;
  const hasWriteAccess = groupsModel.value.some((g) => g.canWrite) || usersModel.value.some((u) => u.canWrite);

  if (props.requireAtLeastOneGroupOrUser && !hasAnyGroupOrUser) {
    return "At least one group or user permission must be provided.";
  }

  if (props.requireAtLeastOneWrite && !hasWriteAccess) {
    return "At least one group or user must have write access.";
  }

  if (props.requireAtLeastTwoUsersIfNoGroups && groupsModel.value.length === 0 && usersModel.value.length < 2) {
    return "Vault requires at least one group or at least two user permissions.";
  }

  return null;
});

const isValid = computed(() => !validationError.value);

const needsPartial = computed(() => props.entityType === "folder" || props.entityType === "vault");

/* ============= REFS ============ */

const groups = ref<GroupMinimised[]>([]);
const users = ref<UserMinimised[]>([]);
const initialGroups = ref<RequestGroupPermission[]>([]);
const initialUsers = ref<RequestUserPermission[]>([]);
const internalLoading = ref(false);
const groupSearch = ref("");
const userSearch = ref("");
const showSelectedGroupsOnly = ref(false);
const showSelectedUsersOnly = ref(false);

/* ============ HOOKS ============ */

onMounted(() => {
  void loadData();
  initialGroups.value = cloneGroups(groupsModel.value);
  initialUsers.value = cloneUsers(usersModel.value);
});

/* =========== METHODS =========== */

function cloneGroups(src: readonly RequestGroupPermission[] = []): RequestGroupPermission[] {
  return src.map((g) => {
    const raw = toRaw(g);
    return "partial" in raw
      ? { groupId: raw.groupId, canWrite: raw.canWrite, partial: raw.partial }
      : { groupId: raw.groupId, canWrite: raw.canWrite };
  });
}

function cloneUsers(src: readonly RequestUserPermission[] = []): RequestUserPermission[] {
  return src.map((u) => {
    const raw = toRaw(u);
    return "partial" in raw
      ? { userId: raw.userId, canWrite: raw.canWrite, partial: raw.partial }
      : { userId: raw.userId, canWrite: raw.canWrite };
  });
}

function reset() {
  groupsModel.value = cloneGroups(initialGroups.value);
  usersModel.value = cloneUsers(initialUsers.value);
}

async function loadData() {
  groups.value = [];
  users.value = [];
  internalLoading.value = true;

  try {
    const [groupsRes, usersRes] = await Promise.all([GroupService.getGroupsList(), UserService.getUsersList("", true)]);
    groups.value = groupsRes.data;
    users.value = usersRes.data;
  } catch (err) {
    handleGenericAxiosError(err);
  } finally {
    internalLoading.value = false;
  }
}

// Group methods
function addGroupWithPermission(groupId: string, canWrite: boolean) {
  const otherGroups = (groupsModel.value || []).filter((g) => g.groupId !== groupId);
  const newGroup: RequestGroupPermission = needsPartial.value
    ? { groupId, canWrite, partial: false }
    : { groupId, canWrite };
  groupsModel.value = [...otherGroups, newGroup];
}

function removeGroup(groupId: string) {
  groupsModel.value = (groupsModel.value || []).filter((g) => g.groupId !== groupId);
}

function isGroupPartial(groupId: string): boolean {
  const group = groupsModel.value.find((g) => g.groupId === groupId);
  if (group === undefined) {
    return false;
  }
  return hasPartial(group) && group.partial;
}

function getPermissionIcon(canWrite: boolean) {
  return PermissionHandler.getIcon(canWrite);
}

function resetGroups() {
  groupsModel.value = cloneGroups(initialGroups.value);
}

function resetUsers() {
  usersModel.value = cloneUsers(initialUsers.value);
}

function getGroupPermission(groupId: string): boolean | null {
  const group = groupsModel.value.find((g) => g.groupId === groupId);
  return group ? group.canWrite : null;
}

function isGroupSelectedWithPermission(groupId: string, canWrite: boolean): boolean {
  const permission = getGroupPermission(groupId);
  return permission !== null && permission === canWrite;
}

function toggleGroupPermission(groupId: string, canWrite: boolean) {
  const currentPermission = getGroupPermission(groupId);
  const isPartial = isGroupPartial(groupId);

  if (currentPermission === canWrite) {
    if (isPartial) {
      // Same permission clicked but partial - remove partial flag
      groupsModel.value = groupsModel.value.map((g) => (g.groupId === groupId ? { ...g, partial: false } : g));
    } else {
      // Same permission clicked and not partial - remove
      removeGroup(groupId);
    }
  } else if (currentPermission !== null) {
    // Different permission - update and remove partial
    groupsModel.value = groupsModel.value.map((g) => (g.groupId === groupId ? { ...g, canWrite, partial: false } : g));
  } else {
    // Not selected - add
    addGroupWithPermission(groupId, canWrite);
  }
}

// User methods
function addUserWithPermission(userId: string, canWrite: boolean) {
  const otherUsers = (usersModel.value || []).filter((u) => u.userId !== userId);
  const newUser: RequestUserPermission = needsPartial.value
    ? { userId, canWrite, partial: false }
    : { userId, canWrite };
  usersModel.value = [...otherUsers, newUser];
}

function removeUser(userId: string) {
  usersModel.value = (usersModel.value || []).filter((u) => u.userId !== userId);
}

function isUserPartial(userId: string): boolean {
  const user = usersModel.value.find((u) => u.userId === userId);
  if (user === undefined) {
    return false;
  }
  return hasUserPartial(user) && user.partial;
}

function getUserPermission(userId: string): boolean | null {
  const user = usersModel.value.find((u) => u.userId === userId);
  return user ? user.canWrite : null;
}

function isUserSelectedWithPermission(userId: string, canWrite: boolean): boolean {
  const permission = getUserPermission(userId);
  return permission !== null && permission === canWrite;
}

function toggleUserPermission(userId: string, canWrite: boolean) {
  const currentPermission = getUserPermission(userId);
  const isPartial = isUserPartial(userId);

  if (currentPermission === canWrite) {
    if (isPartial) {
      // Same permission clicked but partial - remove partial flag
      usersModel.value = usersModel.value.map((u) => (u.userId === userId ? { ...u, partial: false } : u));
    } else {
      // Same permission clicked and not partial - remove
      removeUser(userId);
    }
  } else if (currentPermission !== null) {
    // Different permission - update and remove partial
    usersModel.value = usersModel.value.map((u) => (u.userId === userId ? { ...u, canWrite, partial: false } : u));
  } else {
    // Not selected - add
    addUserWithPermission(userId, canWrite);
  }
}

defineExpose({
  reset,
  isValid,
});
</script>

<template>
  <div class="permission-select">
    <div :class="props.inline ? 'row q-col-gutter-md' : ''">
      <!-- Groups Section -->
      <div :class="props.inline ? 'col-12 col-md-6' : ''">
        <div class="permission-section">
          <div class="section-header">
            <span class="text-subtitle2">Groups</span>
            <div class="header-actions">
              <q-badge
                :label="groupsModel.length"
                :color="showSelectedGroupsOnly ? 'secondary' : 'primary'"
                class="q-mr-sm cursor-pointer"
                @click="showSelectedGroupsOnly = !showSelectedGroupsOnly"
              >
                <q-tooltip>{{ showSelectedGroupsOnly ? "Show all" : "Show selected only" }}</q-tooltip>
              </q-badge>
              <q-btn flat dense size="sm" icon="refresh" @click="resetGroups">
                <q-tooltip>Reset selection</q-tooltip>
              </q-btn>
            </div>
          </div>

          <q-input v-model="groupSearch" dense outlined placeholder="Search groups..." class="search-input">
            <template #prepend>
              <q-icon name="search" size="xs" />
            </template>
            <template v-if="groupSearch" #append>
              <q-icon name="close" size="xs" class="cursor-pointer" @click="groupSearch = ''" />
            </template>
          </q-input>

          <div class="permission-list">
            <div v-if="isLoading" class="permission-list-empty">
              <q-spinner size="sm" />
            </div>
            <div v-else-if="filteredGroups.length === 0" class="permission-list-empty text-grey">No groups found</div>
            <q-list v-else dense>
              <q-item v-for="group in filteredGroups" :key="group.id" dense>
                <q-item-section>
                  <q-item-label>
                    {{ group.name }}
                    <q-badge v-if="isGroupPartial(group.id)" label="partial" color="warning" class="q-ml-xs" />
                  </q-item-label>
                </q-item-section>
                <q-item-section side>
                  <div class="permission-buttons">
                    <q-btn
                      flat
                      dense
                      size="sm"
                      :icon="getPermissionIcon(false)"
                      :color="isGroupSelectedWithPermission(group.id, false) ? 'primary' : undefined"
                      @click="toggleGroupPermission(group.id, false)"
                    >
                      <q-tooltip>Read only</q-tooltip>
                    </q-btn>
                    <q-btn
                      flat
                      dense
                      size="sm"
                      :icon="getPermissionIcon(true)"
                      :color="isGroupSelectedWithPermission(group.id, true) ? 'primary' : undefined"
                      @click="toggleGroupPermission(group.id, true)"
                    >
                      <q-tooltip>Read &amp; Write</q-tooltip>
                    </q-btn>
                  </div>
                </q-item-section>
              </q-item>
            </q-list>
          </div>
        </div>
      </div>

      <!-- Users Section -->
      <div :class="props.inline ? 'col-12 col-md-6' : 'q-mt-md'">
        <div class="permission-section">
          <div class="section-header">
            <span class="text-subtitle2">Users</span>
            <div class="header-actions">
              <q-badge
                :label="usersModel.length"
                :color="showSelectedUsersOnly ? 'secondary' : 'primary'"
                class="q-mr-sm cursor-pointer"
                @click="showSelectedUsersOnly = !showSelectedUsersOnly"
              >
                <q-tooltip>{{ showSelectedUsersOnly ? "Show all" : "Show selected only" }}</q-tooltip>
              </q-badge>
              <q-btn flat dense size="sm" icon="refresh" @click="resetUsers">
                <q-tooltip>Reset selection</q-tooltip>
              </q-btn>
            </div>
          </div>

          <q-input v-model="userSearch" dense outlined placeholder="Search users..." class="search-input">
            <template #prepend>
              <q-icon name="search" size="xs" />
            </template>
            <template v-if="userSearch" #append>
              <q-icon name="close" size="xs" class="cursor-pointer" @click="userSearch = ''" />
            </template>
          </q-input>

          <div class="permission-list">
            <div v-if="isLoading" class="permission-list-empty">
              <q-spinner size="sm" />
            </div>
            <div v-else-if="filteredUsers.length === 0" class="permission-list-empty text-grey">No users found</div>
            <q-list v-else dense>
              <q-item v-for="user in filteredUsers" :key="user.id" dense>
                <q-item-section>
                  <q-item-label>
                    {{ user.username }}
                    <q-badge v-if="isUserPartial(user.id)" label="partial" color="warning" class="q-ml-xs" />
                  </q-item-label>
                  <q-item-label caption>{{ user.email }}</q-item-label>
                </q-item-section>
                <q-item-section side>
                  <div class="permission-buttons">
                    <q-btn
                      flat
                      dense
                      size="sm"
                      :icon="getPermissionIcon(false)"
                      :color="isUserSelectedWithPermission(user.id, false) ? 'primary' : undefined"
                      @click="toggleUserPermission(user.id, false)"
                    >
                      <q-tooltip>Read only</q-tooltip>
                    </q-btn>
                    <q-btn
                      flat
                      dense
                      size="sm"
                      :icon="getPermissionIcon(true)"
                      :color="isUserSelectedWithPermission(user.id, true) ? 'primary' : undefined"
                      @click="toggleUserPermission(user.id, true)"
                    >
                      <q-tooltip>Read &amp; Write</q-tooltip>
                    </q-btn>
                  </div>
                </q-item-section>
              </q-item>
            </q-list>
          </div>
        </div>
      </div>
    </div>

    <!-- Shared validation error (always rendered to reserve space) -->
    <div class="validation-error q-mt-sm text-caption" :class="{ 'text-negative': validationError }">
      {{ validationError || "\u00A0" }}
    </div>
  </div>
</template>

<style scoped lang="scss">
.permission-section {
  .section-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 8px;

    .header-actions {
      display: flex;
      align-items: center;
    }
  }

  .search-input {
    margin-bottom: 8px;
  }
}

.permission-list {
  height: 200px;
  overflow-y: auto;
  border-radius: 4px;
  border: 1px solid rgba(0, 0, 0, 0.12);
}

.permission-list-empty {
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.875rem;
}

.permission-buttons {
  display: flex;
  align-items: center;
  gap: 4px;
}

.body--dark {
  .permission-list {
    border-color: rgba(255, 255, 255, 0.12);
    background: var(--q-dark);
  }
}
</style>
