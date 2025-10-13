<script setup lang="ts">
import GroupsTable from "components/Group/GroupsTable.vue";
import { useQuasar } from "quasar";

/* ============ PROPS ============ */

/* ============ EMITS ============ */

/* ========= LOCAL SCOPE ========= */

const { dark } = useQuasar();

/* ============= REFS ============ */

/* ============ HOOKS ============ */

/* =========== METHODS =========== */
</script>

<template>
  <q-toolbar :class="{ 'bg-dark': dark.isActive }">
    <q-toolbar-title class="row items-center">
      <q-icon name="groups" class="q-mr-sm" />
      Group management
    </q-toolbar-title>
  </q-toolbar>

  <!-- Main Table Content -->
  <GroupsTable />
</template>

<style scoped lang="scss"></style>
