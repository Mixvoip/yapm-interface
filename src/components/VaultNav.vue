<script setup lang="ts">
import { useVaultStore } from "stores/vault-store";

/* ============ PROPS ============ */

const { miniState } = defineProps<{ miniState: boolean }>();

/* ============ EMITS ============ */

/* ========= LOCAL SCOPE ========= */

const vaults = useVaultStore();

/* ============= REFS ============ */

/* ============ HOOKS ============ */

/* =========== METHODS =========== */
</script>

<template>
  <q-list>
    <q-item
      v-for="vault in vaults.vaults.filter((v) => v.private === false)"
      :key="vault.id"
      :to="`/vault/${vault.id}`"
      active-class="bg-primary text-white"
      @click.stop
      class="q-pa-sm"
    >
      <q-item-section avatar class="width-height items-center">
        <q-icon :name="vault.iconName !== '' ? vault.iconName : 'folder'" size="sm" />
      </q-item-section>
      <q-item-section>
        {{ vault.name }}
      </q-item-section>
      <q-tooltip v-if="miniState" anchor="center end" self="center start" :offset="[2, 0]">
        {{ vault.name }}
      </q-tooltip>
    </q-item>
  </q-list>
</template>

<style scoped lang="scss"></style>
