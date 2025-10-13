<script setup lang="ts">
import { useVaultStore } from "stores/vault-store";
import { watch } from "vue";
import { useRoute, useRouter } from "vue-router";
/* ============ PROPS ============ */

/* ============ EMITS ============ */

/* ========= LOCAL SCOPE ========= */

const $router = useRouter();
const $route = useRoute();
const vault = useVaultStore();
/* ============= REFS ============ */

/* ============ HOOKS ============ */
watch(
  () => vault.privateVaultId,
  (newPrivateVaultId) => {
    if (newPrivateVaultId) {
      void $router.replace({ path: `/vault/${newPrivateVaultId}`, query: $route.query });
    }
  },
  { immediate: true }
);
/* =========== METHODS =========== */
</script>

<template>
  <q-page class="column flex-center">
    <q-spinner color="primary" size="5em" />
    <p class="q-mt-md text-grey-6 text-h6">Loading your vaults...</p>
  </q-page>
</template>

<style scoped lang="scss"></style>
