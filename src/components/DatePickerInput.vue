<script setup lang="ts">
import { QPopupProxy } from "quasar";
import { ref } from "vue";

/* ============ PROPS ============ */
/* ============ EMITS ============ */

/* ========= LOCAL SCOPE ========= */
const model = defineModel<string>({ default: "" });

/* ============= REFS ============ */
const popupRef = ref<QPopupProxy>();
const internalDate = ref<string>("");

/* ============ HOOKS ============ */

/* =========== METHODS =========== */
function syncDatePicker() {
  if (!model.value) {
    internalDate.value = "";
    return;
  }

  // Parse various date formats to ensure q-date gets the right format
  const date = new Date(model.value);
  if (isNaN(date.getTime())) {
    internalDate.value = "";
    return;
  }

  // Format to YYYY-MM-DD for q-date
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  internalDate.value = `${year}-${month}-${day}`;
}

function handleDateChange(dateString: string) {
  model.value = dateString;
  popupRef.value?.hide();
}
</script>

<template>
  <q-input v-model="model" v-bind="$attrs">
    <template #append>
      <q-icon name="event" class="cursor-pointer">
        <q-popup-proxy ref="popupRef" @before-show="syncDatePicker">
          <q-date v-model="internalDate" @update:model-value="handleDateChange" mask="YYYY-MM-DD" />
        </q-popup-proxy>
      </q-icon>
    </template>
  </q-input>
</template>

<style scoped lang="scss"></style>
