<script setup lang="ts">
import TheCreateUserForm from "components/User/TheCreateUserForm.vue";

/* ============ PROPS ============ */

const modelValue = defineModel<boolean>({ required: true });

/* ============ EMITS ============ */

const emit = defineEmits<{ userCreated: [] }>();

/* ========= LOCAL SCOPE ========= */

/*============ REFS ============ */

/* ============ HOOKS ============ */

/* =========== METHODS =========== */

function handleSuccess() {
  emit("userCreated");
  modelValue.value = false;
}
</script>

<template>
  <q-dialog v-model="modelValue">
    <TheCreateUserForm @success="handleSuccess">
      <template #append-action>
        <my-q-btn v-close-popup flat label="Cancel" />
      </template>
    </TheCreateUserForm>
  </q-dialog>
</template>

<style scoped lang="scss"></style>
