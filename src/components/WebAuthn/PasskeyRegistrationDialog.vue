<script setup lang="ts">
import { requiredRule } from "src/functions/validation-rules/required-rule";
import { ref } from "vue";

/* ============ PROPS ============ */

const modelValue = defineModel<boolean>({ default: false });

/* ============ EMITS ============ */

const emit = defineEmits<{ submit: [data: { name: string; cacheOnUse: boolean }] }>();

/* ========= LOCAL SCOPE ========= */

/* ============= REFS ============ */

const passkeyName = ref("");
const cacheOnUse = ref(true);

/* ============ HOOKS ============ */

/* =========== METHODS =========== */

function resetForm() {
  passkeyName.value = "";
  cacheOnUse.value = true;
}

function handleSubmit() {
  if (!passkeyName.value.trim()) return;

  emit("submit", {
    name: passkeyName.value.trim(),
    cacheOnUse: cacheOnUse.value,
  });
}
</script>

<template>
  <q-dialog v-model="modelValue" @before-hide="resetForm">
    <my-q-card>
      <q-card-section>
        <h6>Register Passkey</h6>
        <div class="text-subtitle2 text-grey-6">
          Add a passkey to use instead of your master password. Your master password is required to verify your
          identity.
        </div>
      </q-card-section>

      <q-card-section>
        <my-q-form @submit="handleSubmit">
          <q-input
            v-model="passkeyName"
            label="Passkey Name"
            hint='e.g. "YubiKey 5C", "MacBook Touch ID"'
            filled
            :rules="[requiredRule]"
            autofocus
            lazy-rules="ondemand"
          />

          <q-toggle v-model="cacheOnUse" label="Remember for 10 minutes after use" class="q-mt-sm" />

          <q-card-actions align="right" class="q-pa-none q-mt-md">
            <my-q-btn flat label="Cancel" v-close-popup />
            <my-q-btn label="Register" color="primary" type="submit" />
          </q-card-actions>
        </my-q-form>
      </q-card-section>
    </my-q-card>
  </q-dialog>
</template>

<style scoped lang="scss">
.q-card {
  width: 500px;
}
</style>
