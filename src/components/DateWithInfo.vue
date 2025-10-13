<script setup lang="ts">
/* ============ PROPS ============ */
import AutoSelect from "components/AutoSelect.vue";

type Props = {
  date: string | null;
  user: string | null;
};
const props = defineProps<Props>();

/* ============ EMITS ============ */

/* ========= LOCAL SCOPE ========= */

const date = props.date ?? "-";
const user = props.user === null ? "" : "by " + props.user;

/* ============= REFS ============ */

/* ============ HOOKS ============ */

/* =========== METHODS =========== */
</script>

<template>
  <div class="column">
    <AutoSelect>{{ date }}</AutoSelect>
    <div class="text-italic text-grey-6">{{ user }}</div>
  </div>
</template>

<style scoped lang="scss"></style>
