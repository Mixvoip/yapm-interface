<script setup lang="ts">
import { colors } from "quasar";
import type { GroupPermission } from "src/types/Group/GroupPermission";
import { hasPartial } from "src/types/Group/guards";
import { hasUserSharePartial } from "src/types/User/guards";
import type { UserShare } from "src/types/User/UserShare";
import { PermissionHandler } from "src/utils/permission-handler";
import { computed } from "vue";

const { getPaletteColor } = colors;

/* ============ PROPS ============ */

const props = withDefaults(
  defineProps<{
    groups: GroupPermission[];
    users?: UserShare[];
    editable?: boolean;
    editLabel?: string;
  }>(),
  {
    users: () => [],
    editable: false,
    editLabel: "Edit permissions",
  }
);

/* ============ EMITS ============ */
const emit = defineEmits<{ "edit-requested": [] }>();

/* ============ COMPUTED ============ */
const sortedGroups = computed(() => [...props.groups].sort((a, b) => PermissionHandler.compareGroups(a, b)));

const hasGroups = computed(() => props.groups && props.groups.length > 0);

const hasUsers = computed(() => props.users && props.users.length > 0);

const sortedUsers = computed(() => {
  if (!props.users) return [];
  return [...props.users].sort((a, b) => {
    // Sort by canWrite (write first), then by username
    if (a.canWrite !== b.canWrite) {
      return a.canWrite ? -1 : 1;
    }
    return a.username.localeCompare(b.username);
  });
});

const usersWritePercentage = computed(() => {
  if (!props.users || props.users.length === 0) return 0;
  const writeCount = props.users.filter((u) => u.canWrite).length;
  return (writeCount / props.users.length) * 100;
});

const groupsWritePercentage = computed(() => {
  if (!props.groups || props.groups.length === 0) return 0;
  const writeCount = props.groups.filter((g) => g.canWrite).length;
  return (writeCount / props.groups.length) * 100;
});

/* =========== METHODS =========== */

function getGradientStyle(writePercentage: number) {
  const writeColor = getPaletteColor("secondary");
  const readColor = getPaletteColor("grey-6");

  if (writePercentage === 100) {
    return { background: writeColor };
  }
  if (writePercentage === 0) {
    return { background: readColor };
  }

  // Sharp angled transition between the two colors
  return {
    background: `linear-gradient(105deg, ${writeColor} ${writePercentage}%, ${readColor} ${writePercentage}%)`,
  };
}

function getPermissionIcon(canWrite: boolean) {
  return PermissionHandler.getIcon(canWrite);
}

function getPermissionColor(canWrite: boolean) {
  return PermissionHandler.getColor(canWrite);
}

function getUserPermissionLabel(user: UserShare) {
  const base = PermissionHandler.getLabel(user.canWrite);
  return user.partial ? `${base} - partial access` : base;
}

function getGroupPermissionLabel(group: GroupPermission) {
  const base = PermissionHandler.getLabel(group.canWrite);
  return hasPartial(group) && group.partial ? `${base} - partial access` : base;
}
</script>

<template>
  <div class="row items-center q-gutter-x-sm">
    <!-- Users chip with menu -->
    <q-chip v-if="hasUsers" clickable text-color="white" icon="person" :style="getGradientStyle(usersWritePercentage)">
      Users ({{ sortedUsers.length }})
      <q-menu :offset="[0, 8]">
        <div class="users-menu column items-start q-pa-sm">
          <q-chip
            v-for="user in sortedUsers"
            :key="user.id"
            icon="person"
            :color="getPermissionColor(user.canWrite)"
            text-color="white"
            :outline="hasUserSharePartial(user) && user.partial"
            class="q-mb-xs"
          >
            {{ user.username }}
            <q-icon :name="getPermissionIcon(user.canWrite)" size="xs" class="q-ml-xs" />
            <q-tooltip>
              {{ getUserPermissionLabel(user) }}
            </q-tooltip>
          </q-chip>
        </div>
      </q-menu>
    </q-chip>

    <!-- Groups chip with menu -->
    <q-chip v-if="hasGroups" clickable text-color="white" icon="group" :style="getGradientStyle(groupsWritePercentage)">
      Groups ({{ sortedGroups.length }})
      <q-menu :offset="[0, 8]">
        <div class="groups-menu column items-start q-pa-sm">
          <q-chip
            v-for="group in sortedGroups"
            :key="group.id"
            icon="group"
            :color="getPermissionColor(group.canWrite)"
            text-color="white"
            :outline="hasPartial(group) && group.partial"
            class="q-mb-xs"
          >
            {{ group.name }}
            <q-icon :name="getPermissionIcon(group.canWrite)" size="xs" class="q-ml-xs" />
            <q-tooltip>
              {{ getGroupPermissionLabel(group) }}
            </q-tooltip>
          </q-chip>
        </div>
      </q-menu>
    </q-chip>

    <q-btn
      v-if="props.editable"
      flat
      dense
      round
      icon="manage_accounts"
      class="q-ml-xs"
      :aria-label="props.editLabel"
      @click="emit('edit-requested')"
    >
      <q-tooltip>{{ props.editLabel }}</q-tooltip>
    </q-btn>
  </div>
</template>

<style scoped lang="scss">
.users-menu,
.groups-menu {
  max-height: 400px;
  overflow-y: auto;
}
</style>
