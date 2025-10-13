<script setup lang="ts">
import { QForm } from "quasar";
import { ref } from "vue";

/* ============ PROPS ============ */

/* ============ EMITS ============ */

const emit = defineEmits<{ (event: "submit", $event: Event): void }>();

/* ========= LOCAL SCOPE ========= */

/* ============= REFS ============ */

const qFormRef = ref<InstanceType<typeof QForm>>();

/* ============ HOOKS ============ */

/* =========== METHODS =========== */
const onSubmit = async (e: Event) => {
  if (qFormRef.value === undefined) {
    return;
  }

  qFormRef.value.resetValidation();
  const valid = await qFormRef.value.validate();
  if (!valid) {
    return;
  }

  emit("submit", e);
};
</script>

<template>
  <q-form greedy ref="qFormRef" @submit="onSubmit($event)">
    <slot />
  </q-form>
</template>

<style scoped lang="scss"></style>
