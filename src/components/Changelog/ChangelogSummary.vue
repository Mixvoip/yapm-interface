<script setup lang="ts">
import { storeToRefs } from "pinia";
import type { ChangelogSummarized } from "src/types/Changelog/ChangelogSummarized";
import { useAuthStore } from "stores/auth-store";
import { ref } from "vue";

/* ============ PROPS ============ */
const props = withDefaults(
  defineProps<{
    changelogSummaries: ChangelogSummarized[];
    entityId: string;
    isLoading?: boolean;
  }>(),
  {
    isLoading: false,
  }
);

/* ============ EMITS ============ */

const emit = defineEmits<{
  "entry-clicked": [id: string];
  reload: [all: boolean];
}>();

/* ========= LOCAL SCOPE ========= */
const { isAdmin } = storeToRefs(useAuthStore());

/* ============= REFS ============ */
const floatingShowOptions = ref(false);
const showingAll = ref(false);

/* ============ HOOKS ============ */

/* =========== METHODS =========== */
function onEntryClicked(id: string) {
  emit("entry-clicked", id);
}

function onShowMore() {
  showingAll.value = true;
  emit("reload", true);
}

function onShowLess() {
  showingAll.value = false;
  floatingShowOptions.value = false;
  emit("reload", false);
}

function onIntersection(entry: IntersectionObserverEntry) {
  floatingShowOptions.value = !entry.isIntersecting;
  return true;
}
</script>

<template>
  <div v-if="props.isLoading" class="row items-center q-pa-md">
    <q-spinner color="primary" size="2em" class="q-mr-sm" />
    <div class="text-grey-6">Loading changelog...</div>
  </div>

  <!-- Empty State -->
  <div v-else-if="props.changelogSummaries.length === 0" class="row items-center q-pa-md">
    <q-icon name="history" color="grey-5" size="2em" class="q-mr-sm" />
    <div class="text-grey-6">No change history available</div>
  </div>

  <!-- Change Log Entries -->
  <q-list v-else>
    <q-item
      v-for="(entry, index) in props.changelogSummaries"
      :key="index"
      clickable
      class="q-pt-sm"
      @click="onEntryClicked(entry.id)"
    >
      <q-item-section>
        <q-item-label overline class="text-grey-7">
          {{ entry.timeStamp }}
        </q-item-label>
        <q-item-label>
          <strong class="text-primary">{{ entry.userEmail }}</strong> updated
          <q-chip
            v-for="field in entry.fields"
            :key="field"
            size="sm"
            color="grey-3"
            text-color="grey-8"
            :ripple="false"
            :label="field"
          />
        </q-item-label>
      </q-item-section>
    </q-item>
  </q-list>

  <span v-if="showingAll" v-intersection="onIntersection"></span>

  <div v-if="props.changelogSummaries.length > 0 || isAdmin" class="row items-center">
    <div :class="['row items-center q-px-md q-py-xs show-options', floatingShowOptions ? 'fixed-bottom-right' : '']">
      <template v-if="props.changelogSummaries.length > 0">
        <div v-if="showingAll" class="clickable-text" @click="onShowLess">Show less</div>
        <div v-else class="clickable-text" @click="onShowMore">Show more</div>
      </template>
      <router-link v-if="isAdmin" :to="`/admin/audit-logs?search=${entityId}`" class="show-all q-py-xs">
        Audit logs
      </router-link>
    </div>
  </div>
</template>

<style scoped lang="scss">
.show-options {
  column-gap: 20px;

  &.fixed-bottom-right {
    font-size: large;
    position: fixed;
    bottom: 16px;
    right: 16px;
    z-index: $z-fab;
  }

  .show-all {
    color: black;
    text-decoration: none;
    &:hover {
      text-decoration: underline;
    }
  }

  .clickable-text {
    cursor: pointer;
    transition: opacity 0.2s ease;

    &:hover {
      opacity: 0.7;
    }
  }
}

@media (prefers-color-scheme: dark) {
  .show-options .show-all {
    color: white;
  }
}
</style>
