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
    hideUsers?: boolean;
    entityType?: "password" | "folder" | "vault";
  }>(),
  {
    loading: false,
    requireAtLeastOneGroupOrUser: false,
    requireAtLeastOneWrite: false,
    requireAtLeastTwoUsersIfNoGroups: false,
    hideUsers: false,
    entityType: "password",
  }
);

/* ========= LOCAL SCOPE ========= */

const sortedGroups = computed(() => {
  return [...groupsModel.value].sort((a, b) => PermissionHandler.compareGroups(a, b));
});

const sortedUsers = computed(() => {
  return [...usersModel.value].sort((a, b) => {
    // Sort by canWrite (write first)
    if (a.canWrite !== b.canWrite) {
      return a.canWrite ? -1 : 1;
    }
    return 0;
  });
});

const selectedGroupIds = computed(() => {
  return sortedGroups.value.map((g) => g.groupId);
});

const selectedUserIds = computed(() => {
  return sortedUsers.value.map((u) => u.userId);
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
const filteredGroups = ref<GroupMinimised[]>([]);
const filteredUsers = ref<UserMinimised[]>([]);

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
    const [groupsRes, usersRes] = await Promise.all([
      GroupService.getGroupsList(),
      props.hideUsers ? Promise.resolve({ data: [] }) : UserService.getUsersList("", true),
    ]);
    groups.value = groupsRes.data;
    filteredGroups.value = groupsRes.data;
    users.value = usersRes.data;
    filteredUsers.value = usersRes.data;
  } catch (err) {
    handleGenericAxiosError(err);
  } finally {
    internalLoading.value = false;
  }
}

// Group methods
function filterGroups(val: string, update: (fn: () => void) => void) {
  update(() => {
    if (val === "") {
      filteredGroups.value = groups.value;
    } else {
      const needle = val.toLowerCase();
      filteredGroups.value = groups.value.filter((g) => g.name.toLowerCase().includes(needle));
    }
  });
}

function addGroupWithPermission(groupId: string, canWrite: boolean) {
  const updatedGroups = [...(groupsModel.value || [])];
  const otherGroups = updatedGroups.filter((g) => g.groupId !== groupId);
  let newGroup: RequestGroupPermission;
  if (needsPartial.value) {
    newGroup = { groupId: groupId, canWrite: canWrite, partial: false };
  } else {
    newGroup = { groupId: groupId, canWrite: canWrite };
  }
  otherGroups.push(newGroup);
  groupsModel.value = otherGroups;
}

function removeGroup(groupId: string) {
  groupsModel.value = (groupsModel.value || []).filter((g) => g.groupId !== groupId);
}

function getGroupName(groupId: string): string {
  return groups.value.find((g) => g.id === groupId)?.name ?? groupId;
}

function getGroupWriteAccess(groupId: string): boolean {
  return groupsModel.value?.find((g) => g.groupId === groupId)?.canWrite ?? false;
}

function isGroupSelected(groupId: string): boolean {
  return groupsModel.value?.some((g) => g.groupId === groupId) ?? false;
}

function isGroupPartial(groupId: string): boolean {
  const group = groupsModel.value.find((g) => g.groupId === groupId);
  if (group === undefined) {
    return false;
  }
  return hasPartial(group) && group.partial;
}

function getGroupPermissionLabel(groupId: string) {
  const canWrite = getGroupWriteAccess(groupId);
  return PermissionHandler.getLabel(canWrite);
}

function getGroupPermissionIcon(groupId: string | boolean) {
  let canWrite;
  if (typeof groupId === "string") {
    canWrite = getGroupWriteAccess(groupId);
  } else {
    canWrite = groupId;
  }
  return PermissionHandler.getIcon(canWrite);
}

function getGroupPermissionColor(groupId: string) {
  const canWrite = getGroupWriteAccess(groupId);
  return PermissionHandler.getColor(canWrite);
}

// User methods
function filterUsers(val: string, update: (fn: () => void) => void) {
  update(() => {
    if (val === "") {
      filteredUsers.value = users.value;
    } else {
      const needle = val.toLowerCase();
      filteredUsers.value = users.value.filter(
        (u) => u.username.toLowerCase().includes(needle) || u.email.toLowerCase().includes(needle)
      );
    }
  });
}

function addUserWithPermission(userId: string, canWrite: boolean) {
  const updatedUsers = [...(usersModel.value || [])];
  const otherUsers = updatedUsers.filter((u) => u.userId !== userId);
  let newUser: RequestUserPermission;
  if (needsPartial.value) {
    newUser = { userId: userId, canWrite: canWrite, partial: false };
  } else {
    newUser = { userId: userId, canWrite: canWrite };
  }
  otherUsers.push(newUser);
  usersModel.value = otherUsers;
}

function removeUser(userId: string) {
  usersModel.value = (usersModel.value || []).filter((u) => u.userId !== userId);
}

function getUserName(userId: string): string {
  return users.value.find((u) => u.id === userId)?.username ?? userId;
}

function getUserWriteAccess(userId: string): boolean {
  return usersModel.value?.find((u) => u.userId === userId)?.canWrite ?? false;
}

function isUserSelected(userId: string): boolean {
  return usersModel.value?.some((u) => u.userId === userId) ?? false;
}

function isUserPartial(userId: string): boolean {
  const user = usersModel.value.find((u) => u.userId === userId);
  if (user === undefined) {
    return false;
  }
  return hasUserPartial(user) && user.partial;
}

function getUserPermissionLabel(userId: string) {
  const canWrite = getUserWriteAccess(userId);
  return PermissionHandler.getLabel(canWrite);
}

function getUserPermissionIcon(userId: string | boolean) {
  let canWrite;
  if (typeof userId === "string") {
    canWrite = getUserWriteAccess(userId);
  } else {
    canWrite = userId;
  }
  return PermissionHandler.getIcon(canWrite);
}

function getUserPermissionColor(userId: string) {
  const canWrite = getUserWriteAccess(userId);
  return PermissionHandler.getColor(canWrite);
}

defineExpose({
  reset,
  isValid,
});
</script>

<template>
  <div class="permission-select">
    <!-- Groups Select -->
    <q-select
      :model-value="selectedGroupIds"
      :options="filteredGroups"
      label="Groups"
      option-label="name"
      option-value="id"
      use-chips
      multiple
      filled
      use-input
      input-debounce="300"
      :loading="isLoading"
      popup-content-class="select-list-popup"
      behavior="menu"
      @filter="filterGroups"
    >
      <template #append>
        <my-q-btn icon="refresh" @click.stop.prevent="reset" />
        <q-tooltip>Reset selection</q-tooltip>
      </template>

      <template #selected-item="scope">
        <q-chip
          removable
          @remove="removeGroup(scope.opt)"
          :color="getGroupPermissionColor(scope.opt)"
          text-color="white"
          :outline="isGroupPartial(scope.opt)"
          class="q-ma-xs"
        >
          {{ getGroupName(scope.opt) }}
          <q-icon :name="getGroupPermissionIcon(scope.opt)" size="xs" class="q-ml-xs" />
          <q-tooltip>
            {{ getGroupPermissionLabel(scope.opt) }}
            <template v-if="isGroupPartial(scope.opt)">- partial access</template>
          </q-tooltip>
        </q-chip>
      </template>

      <template #option="scope">
        <q-item v-bind="scope.itemProps" :clickable="false">
          <q-item-section>
            <q-item-label>{{ scope.opt.name }}</q-item-label>
          </q-item-section>
          <q-item-section class="flex-row q-gutter-xs">
            <q-btn
              round
              flat
              size="sm"
              :icon="getGroupPermissionIcon(false)"
              class="cursor-pointer"
              :class="
                isGroupSelected(scope.opt.id) && !getGroupWriteAccess(scope.opt.id) ? 'text-primary' : 'not-selected'
              "
              @click.stop="addGroupWithPermission(scope.opt.id, false)"
            >
              <q-tooltip>Add with read permission</q-tooltip>
            </q-btn>
            <q-btn
              round
              flat
              size="sm"
              :icon="getGroupPermissionIcon(true)"
              class="cursor-pointer"
              :class="
                isGroupSelected(scope.opt.id) && getGroupWriteAccess(scope.opt.id) ? 'text-primary' : 'not-selected'
              "
              @click.stop="addGroupWithPermission(scope.opt.id, true)"
            >
              <q-tooltip>Add with write permission</q-tooltip>
            </q-btn>
          </q-item-section>
        </q-item>
      </template>

      <template #no-option>
        <q-item>
          <q-item-section class="text-grey">No groups found</q-item-section>
        </q-item>
      </template>
    </q-select>

    <!-- Users Select -->
    <q-select
      v-if="!props.hideUsers"
      :model-value="selectedUserIds"
      :options="filteredUsers"
      label="Users"
      option-label="username"
      option-value="id"
      use-chips
      multiple
      filled
      use-input
      input-debounce="300"
      :loading="isLoading"
      popup-content-class="select-list-popup"
      behavior="menu"
      class="q-mt-md"
      @filter="filterUsers"
    >
      <template #append>
        <my-q-btn icon="refresh" @click.stop.prevent="reset" />
        <q-tooltip>Reset selection</q-tooltip>
      </template>

      <template #selected-item="scope">
        <q-chip
          removable
          @remove="removeUser(scope.opt)"
          :color="getUserPermissionColor(scope.opt)"
          text-color="white"
          :outline="isUserPartial(scope.opt)"
          class="q-ma-xs"
        >
          {{ getUserName(scope.opt) }}
          <q-icon :name="getUserPermissionIcon(scope.opt)" size="xs" class="q-ml-xs" />
          <q-tooltip>
            {{ getUserPermissionLabel(scope.opt) }}
            <template v-if="isUserPartial(scope.opt)">- partial access</template>
          </q-tooltip>
        </q-chip>
      </template>

      <template #option="scope">
        <q-item v-bind="scope.itemProps" :clickable="false">
          <q-item-section>
            <q-item-label>{{ scope.opt.username }}</q-item-label>
            <q-item-label caption>{{ scope.opt.email }}</q-item-label>
          </q-item-section>
          <q-item-section class="flex-row q-gutter-xs">
            <q-btn
              round
              flat
              size="sm"
              :icon="getUserPermissionIcon(false)"
              class="cursor-pointer"
              :class="
                isUserSelected(scope.opt.id) && !getUserWriteAccess(scope.opt.id) ? 'text-primary' : 'not-selected'
              "
              @click.stop="addUserWithPermission(scope.opt.id, false)"
            >
              <q-tooltip>Add with read permission</q-tooltip>
            </q-btn>
            <q-btn
              round
              flat
              size="sm"
              :icon="getUserPermissionIcon(true)"
              class="cursor-pointer"
              :class="
                isUserSelected(scope.opt.id) && getUserWriteAccess(scope.opt.id) ? 'text-primary' : 'not-selected'
              "
              @click.stop="addUserWithPermission(scope.opt.id, true)"
            >
              <q-tooltip>Add with write permission</q-tooltip>
            </q-btn>
          </q-item-section>
        </q-item>
      </template>

      <template #no-option>
        <q-item>
          <q-item-section class="text-grey">No users found</q-item-section>
        </q-item>
      </template>
    </q-select>

    <!-- Shared validation error -->
    <div v-if="validationError" class="text-negative q-mt-sm text-caption">
      {{ validationError }}
    </div>
  </div>
</template>

<style scoped lang="scss">
.flex-row {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: end;

  .not-selected {
    color: #000;
  }
}

@media (prefers-color-scheme: dark) {
  .flex-row {
    .not-selected {
      color: #fff;
    }
  }
}
</style>
