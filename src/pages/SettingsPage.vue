<script setup lang="ts">
import ChangePasswordCard from "components/Settings/ChangePasswordCard.vue";
import ImportPasswordsCard from "components/Settings/ImportPasswordsCard.vue";
import PasskeyListCard from "components/WebAuthn/PasskeyListCard.vue";

/* ============ PROPS ============ */

/* ============ EMITS ============ */

/* ========= LOCAL SCOPE ========= */

/* ============= REFS ============ */

/* ============ HOOKS ============ */

/* =========== METHODS =========== */
</script>

<template>
  <q-page padding class="settings-page">
    <div class="row items-center q-mb-md">
      <q-icon name="settings" size="sm" class="q-mr-sm" />
      <h6 class="q-ma-none">Settings</h6>
    </div>
    <div class="row q-col-gutter-md">
      <div class="col-12 col-md-6">
        <ChangePasswordCard />
      </div>
      <div class="col-12 col-md-6">
        <PasskeyListCard />
      </div>
      <div class="col-12">
        <ImportPasswordsCard />
      </div>
    </div>
  </q-page>
</template>

<style scoped lang="scss">
.settings-page {
  height: 100vh;
  overflow: auto;
}
</style>
