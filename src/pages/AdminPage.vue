<script setup lang="ts">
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
  <q-toolbar :class="['toolbar', { 'bg-dark': dark.isActive }]">
    <q-toolbar-title class="row items-center">
      <q-icon name="admin_panel_settings" class="q-mr-sm" />
      Admin dashboard
    </q-toolbar-title>
    <q-tabs align="center" indicator-color="transparent">
      <q-route-tab name="users" active-class="bg-primary text-white" to="/admin/users" label="Users" />
      <q-route-tab name="groups" active-class="bg-primary text-white" to="/admin/groups" label="Groups" />
      <q-route-tab name="audit-logs" active-class="bg-primary text-white" to="/admin/audit-logs" label="Audit Logs" />
      <q-route-tab name="share-processes" active-class="bg-primary text-white" to="/admin/shares" label="Shares" />
    </q-tabs>
    <q-space />
  </q-toolbar>
  <router-view></router-view>
</template>

<style scoped lang="scss">
.toolbar {
  border-bottom: 1px solid $primary;
}

.q-tabs {
  min-height: 49px;
}

@media (prefers-color-scheme: dark) {
  .toolbar {
    border-bottom-color: $dark-primary;
  }
}
</style>
