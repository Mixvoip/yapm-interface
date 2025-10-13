<script setup lang="ts">
import ShareProcessesTable from "components/ShareProcess/ShareProcessesTable.vue";
import { useQuasar } from "quasar";
import { useAuthStore } from "stores/auth-store";

/* ============ PROPS ============ */
const props = defineProps<{ search?: string }>();
/* ============ EMITS ============ */

/* ========= LOCAL SCOPE ========= */

const { dark } = useQuasar();
const { userEmail } = useAuthStore();

/* ============= REFS ============ */

/* ============ HOOKS ============ */

/* =========== METHODS =========== */
</script>

<template>
  <q-toolbar :class="{ 'bg-dark': dark.isActive }">
    <q-toolbar-title class="row items-center">
      <q-icon name="share" class="q-mr-sm" />
      My shares
    </q-toolbar-title>
  </q-toolbar>

  <ShareProcessesTable disable-user-filter :forced-user-email="userEmail" :search="props.search" />
</template>

<style scoped lang="scss"></style>
