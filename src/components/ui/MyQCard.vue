<script setup lang="ts">
/* ============ PROPS ============ */

/* ============ EMITS ============ */

/* ========= LOCAL SCOPE ========= */

/* ============= REFS ============ */

/* ============ HOOKS ============ */

/* =========== METHODS =========== */
</script>

<template>
  <q-card bordered class="my-q-card q-pa-lg">
    <slot />
  </q-card>
</template>

<style lang="scss">
.my-q-card {
  background-color: $grey-2;
  h6 {
    color: $accent;
    margin: 0 0 1rem;
    text-align: center;
  }
}

@media (prefers-color-scheme: dark) {
  .my-q-card {
    background-color: $grey-10;
    h6 {
      color: $dark-accent;
    }
  }
}
</style>
