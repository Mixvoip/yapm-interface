<script setup lang="ts">
import ShareProcessesTable from "components/ShareProcess/ShareProcessesTable.vue";
import TimeBasedSharesTable from "components/TimeBasedShare/TimeBasedSharesTable.vue";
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
  <q-page>
    <q-toolbar :class="{ 'bg-dark': dark.isActive }">
      <q-toolbar-title class="row items-center">
        <q-icon name="share" class="q-mr-sm" />
        My shares
      </q-toolbar-title>
    </q-toolbar>

    <div class="text-h6 q-ma-md q-mb-none">Permission share processes</div>
    <ShareProcessesTable disable-user-filter :forced-user-email="userEmail" :search="props.search" />

    <div class="text-h6 q-ma-md q-mb-none">Time-based password shares</div>
    <TimeBasedSharesTable />
  </q-page>
</template>

<style scoped lang="scss"></style>
