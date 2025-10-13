<script setup lang="ts">
import type { ValidationRule } from "quasar";
import { handleGenericAxiosError } from "src/functions/handle-generic-axios-error";
import GroupService from "src/services/GroupService";
import type { GroupMinimised } from "src/types/Group/GroupMinimised";
import { hasPartial, isFolderArray, isVaultArray } from "src/types/Requests/Group/guards";
import type { RequestGroupPermission } from "src/types/Requests/Group/RequestGroupPermission";
import { PermissionHandler } from "src/utils/permission-handler";
import { computed, onMounted, ref, toRaw } from "vue";

/* ============ PROPS ============ */

const modelValue = defineModel<RequestGroupPermission[]>({ required: true });

const props = withDefaults(
  defineProps<{
    loading?: boolean;
    requireAtLeastOneGroup?: boolean;
    requireAtLeastOneWrite?: boolean;
  }>(),
  {
    loading: false,
    requireAtLeastOneGroup: false,
    requireAtLeastOneWrite: false,
  }
);

/* ============= REFS ============ */

const groups = ref<GroupMinimised[]>([]);
const initialGroups = ref<RequestGroupPermission[]>([]);
const internalLoading = ref(false);

/* ============ COMPUTED ============ */
const sortedGroups = computed(() => {
  return [...modelValue.value].sort((a, b) => PermissionHandler.compareGroups(a, b));
});

const selectedGroupIds = computed(() => {
  return sortedGroups.value.map((g) => g.groupId);
});

const isLoading = computed(() => {
  return props.loading || internalLoading.value;
});

const mergedRules = computed<ValidationRule[]>(() => {
  const rules: ValidationRule[] = [];

  if (props.requireAtLeastOneGroup) {
    rules.push(() => (modelValue.value && modelValue.value.length > 0) || "Please select at least one group.");
  }

  if (props.requireAtLeastOneWrite) {
    rules.push(
      () => (modelValue.value?.some((g) => g.canWrite) ?? false) || "At least one group must have write access."
    );
  }

  return rules;
});

/* ============ HOOKS ============ */

onMounted(() => {
  void loadGroups();
  initialGroups.value = cloneGroups(modelValue.value);
});

/* =========== METHODS =========== */
function cloneGroups(src: readonly RequestGroupPermission[] = []): RequestGroupPermission[] {
  return src.map((g) => {
    const raw = toRaw(g); // unwrap item proxy
    // rebuild as a fresh plain object (handles both shapes)
    return "partial" in raw
      ? { groupId: raw.groupId, canWrite: raw.canWrite, partial: raw.partial }
      : { groupId: raw.groupId, canWrite: raw.canWrite };
  });
}

function reset() {
  modelValue.value = cloneGroups(initialGroups.value);
}

async function loadGroups() {
  groups.value = [];
  internalLoading.value = true;

  try {
    const res = await GroupService.getGroupsList();
    groups.value = res.data;
  } catch (err) {
    handleGenericAxiosError(err);
  } finally {
    internalLoading.value = false;
  }
}

function addGroupWithPermission(groupId: string, canWrite: boolean) {
  const updatedGroups = [...(modelValue.value || [])];

  // Remove if already exists
  const filteredGroups = updatedGroups.filter((g) => g.groupId !== groupId);
  let newGroup: RequestGroupPermission;
  if (isVaultArray(modelValue.value) || isFolderArray(modelValue.value)) {
    newGroup = { groupId: groupId, canWrite: canWrite, partial: false };
  } else {
    newGroup = { groupId: groupId, canWrite: canWrite };
  }

  // Add with new permission
  filteredGroups.push(newGroup);

  modelValue.value = filteredGroups;
}

function removeGroup(groupId: string) {
  modelValue.value = (modelValue.value || []).filter((g) => g.groupId !== groupId);
}

function getGroupName(groupId: string): string {
  return groups.value.find((g) => g.id === groupId)?.name ?? groupId;
}

function getGroupWriteAccess(groupId: string): boolean {
  return modelValue.value?.find((g) => g.groupId === groupId)?.canWrite ?? false;
}

function isGroupSelected(groupId: string): boolean {
  return modelValue.value?.some((g) => g.groupId === groupId) ?? false;
}

function isGroupPartial(groupId: string): boolean {
  const group = modelValue.value.find((g) => g.groupId === groupId);
  if (group === undefined) {
    return false;
  }

  return hasPartial(group) && group.partial;
}

function getPermissionLabel(groupId: string) {
  const canWrite = getGroupWriteAccess(groupId);
  return PermissionHandler.getLabel(canWrite);
}

function getPermissionIcon(groupId: string | boolean) {
  let canWrite;

  if (typeof groupId === "string") {
    canWrite = getGroupWriteAccess(groupId);
  } else {
    canWrite = groupId;
  }

  return PermissionHandler.getIcon(canWrite);
}

function getPermissionColor(groupId: string) {
  const canWrite = getGroupWriteAccess(groupId);
  return PermissionHandler.getColor(canWrite);
}
</script>

<template>
  <q-select
    :model-value="selectedGroupIds"
    :options="groups"
    label="Groups & Permissions"
    option-label="name"
    option-value="id"
    use-chips
    multiple
    filled
    bottom-slots
    :loading="isLoading"
    popup-content-class="select-list-popup"
    behavior="menu"
    :rules="mergedRules"
    lazy-rules="ondemand"
  >
    <template #append>
      <my-q-btn icon="refresh" @click.stop.prevent="reset" />
      <q-tooltip>Reset group selection</q-tooltip>
    </template>
    <!-- Custom selected chips -->
    <template #selected-item="scope">
      <q-chip
        removable
        @remove="removeGroup(scope.opt)"
        :color="getPermissionColor(scope.opt)"
        text-color="white"
        :outline="isGroupPartial(scope.opt)"
        class="q-ma-xs"
      >
        {{ getGroupName(scope.opt) }}
        <q-icon :name="getPermissionIcon(scope.opt)" size="xs" class="q-ml-xs" />
        <q-tooltip>
          {{ getPermissionLabel(scope.opt) }}
          <template v-if="isGroupPartial(scope.opt)">- partial access</template>
        </q-tooltip>
      </q-chip>
    </template>

    <!-- Custom option items -->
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
            :icon="getPermissionIcon(false)"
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
            :icon="getPermissionIcon(true)"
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

    <!-- No selection message -->
    <template #no-option>
      <q-item>
        <q-item-section class="text-grey">No groups available</q-item-section>
      </q-item>
    </template>
  </q-select>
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
