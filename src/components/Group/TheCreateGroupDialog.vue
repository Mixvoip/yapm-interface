<script setup lang="ts">
import TheCreateGroupForm from "components/Group/TheCreateGroupForm.vue";

/* ============ PROPS ============ */

const modelValue = defineModel<boolean>({ required: true });

/* ============ EMITS ============ */

const emit = defineEmits<{ groupCreated: [] }>();

/* ========= LOCAL SCOPE ========= */

/* ============= REFS ============ */

/* ============ HOOKS ============ */

/* =========== METHODS =========== */

function handleSuccess() {
  emit("groupCreated");
  modelValue.value = false;
}
</script>

<template>
  <q-dialog v-model="modelValue">
    <TheCreateGroupForm @success="handleSuccess">
      <template #append-action>
        <my-q-btn v-close-popup flat label="Cancel" />
      </template>
    </TheCreateGroupForm>
  </q-dialog>
</template>

<style scoped lang="scss"></style>
