<script setup lang="ts">
import TimeBasedShareDetailsForm from "components/TimeBasedShare/TimeBasedShareDetailsForm.vue";
import type { TimeBasedShare } from "src/types/TimeBasedShare/TimeBasedShare";

/* ============ PROPS ============ */

const modelValue = defineModel<boolean>({ required: true });
defineProps<{
  shareInfo: TimeBasedShare;
}>();
</script>

<template>
  <q-dialog v-model="modelValue">
    <my-q-card class="time-based-share-info-dialog">
      <q-card-section>
        <h6>Shared Password</h6>
      </q-card-section>

      <q-card-section>
        <TimeBasedShareDetailsForm :share-info="shareInfo" />
      </q-card-section>

      <q-card-actions align="right" class="q-pa-md">
        <my-q-btn v-close-popup flat label="Close" />
      </q-card-actions>
    </my-q-card>
  </q-dialog>
</template>

<style scoped lang="scss">
.time-based-share-info-dialog {
  width: 600px;
  max-width: 90vw;
}
</style>
