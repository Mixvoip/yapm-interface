<script setup lang="ts">
/* ============ PROPS ============ */
const enabled = defineModel<boolean>({ required: true });
/* ============ EMITS ============ */

/* ========= LOCAL SCOPE ========= */

/* ============= REFS ============ */

/* ============ HOOKS ============ */

/* =========== METHODS =========== */
</script>

<template>
  <div class="relative-position input-toggle">
    <q-checkbox v-model="enabled" class="enable-edit" />
    <slot :disabled="!enabled" />
  </div>
</template>

<style scoped lang="scss">
.input-toggle {
  .enable-edit {
    cursor: pointer;
    position: absolute;
    top: 10px;
    left: 10px;
    z-index: $z-menu;
  }

  :deep(.q-field__label) {
    padding-left: 60px;
  }

  :deep(input) {
    text-indent: 45px;
  }
}
</style>
