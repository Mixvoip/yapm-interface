<script setup lang="ts">
import TheRegisterForm from "components/Auth/TheRegisterForm.vue";

/* ============ PROPS ============ */

const { token } = defineProps<{ token: string }>();

/* ============ EMITS ============ */

/* ========= LOCAL SCOPE ========= */

/* ============= REFS ============ */

/* ============ HOOKS ============ */

/* =========== METHODS =========== */
</script>

<template>
  <q-page class="row items-center justify-evenly">
    <TheRegisterForm :token="token" />
  </q-page>
</template>

<style scoped lang="scss"></style>
