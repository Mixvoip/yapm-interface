<script setup lang="ts">
import type { GroupPermission } from "src/types/Group/GroupPermission";
import { hasPartial } from "src/types/Group/guards";
import { PermissionHandler } from "src/utils/permission-handler";
import { computed } from "vue";

/* ============ PROPS ============ */

const props = withDefaults(
  defineProps<{
    groups: GroupPermission[];
    editable?: boolean;
    editLabel?: string;
  }>(),
  {
    editable: false,
    editLabel: "Edit permissions",
  }
);

/* ============ EMITS ============ */
const emit = defineEmits<{ "edit-requested": [] }>();

/* ============ COMPUTED ============ */
const sortedGroups = computed(() => [...props.groups].sort((a, b) => PermissionHandler.compareGroups(a, b)));
/* =========== METHODS =========== */

function getPermissionLabel(canWrite: boolean) {
  return PermissionHandler.getLabel(canWrite);
}

function getPermissionIcon(canWrite: boolean) {
  return PermissionHandler.getIcon(canWrite);
}

function getPermissionColor(canWrite: boolean) {
  return PermissionHandler.getColor(canWrite);
}
</script>

<template>
  <div class="row items-center q-gutter-x-sm">
    <q-chip
      v-for="group in sortedGroups"
      :key="group.id"
      icon="group"
      :color="getPermissionColor(group.canWrite)"
      text-color="white"
      :outline="hasPartial(group) && group.partial"
    >
      {{ group.name }}
      <q-icon :name="getPermissionIcon(group.canWrite)" size="xs" class="q-ml-xs" />
      <q-tooltip>
        {{ getPermissionLabel(group.canWrite) }}
        <template v-if="hasPartial(group) && group.partial">- partial access</template>
      </q-tooltip>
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

<style scoped lang="scss"></style>
