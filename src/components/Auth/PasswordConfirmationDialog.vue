<script setup lang="ts">
import { requiredRule } from "src/functions/validation-rules/required-rule";
import { ref } from "vue";

/* ============ PROPS ============ */
const modelValue = defineModel<boolean>({ default: false });
const props = withDefaults(
  defineProps<{
    title?: string;
    subtitle?: string;
    isLoading?: boolean;
    allowCaching?: boolean;
    showPasskeyOption?: boolean;
    passkeyLoading?: boolean;
  }>(),
  {
    allowCaching: true,
    showPasskeyOption: false,
    passkeyLoading: false,
  }
);

/* ============ EMITS ============ */
const emit = defineEmits<{
  "password-entered": [
    data: {
      password: string;
      shouldCache: boolean;
    },
  ];
  "cancel-password-request": [];
  "passkey-requested": [];
}>();

/* ============= REFS ============ */
const password = ref<string>("");
const passwordVisible = ref(false);
const cachePassword = ref<boolean>(false);

/* =========== METHODS =========== */
function resetForm() {
  password.value = "";
  passwordVisible.value = false;
  cachePassword.value = false;
}

function beforeHide() {
  resetForm();
  emit("cancel-password-request");
}

function handleSubmit() {
  if (!password.value) {
    return;
  }

  emit("password-entered", {
    password: password.value,
    shouldCache: cachePassword.value,
  });
}
</script>

<template>
  <q-dialog v-model="modelValue" @before-hide="beforeHide">
    <my-q-card>
      <q-card-section class="row items-center">
        <h6>
          <q-icon name="security" size="1em" class="q-mr-xs" />
          {{ props.title || "Authentication required" }}
        </h6>
        <div class="text-subtitle2 text-grey-6">
          {{ props.subtitle || "Enter your password to view sensitive data" }}
        </div>
      </q-card-section>
      <q-card-section class="q-pt-none">
        <my-q-form @submit="handleSubmit">
          <q-input
            v-model="password"
            :type="passwordVisible ? 'text' : 'password'"
            label="Your password"
            filled
            :rules="[requiredRule]"
            autofocus
            lazy-rules="ondemand"
            :disable="props.isLoading"
          >
            <template #append>
              <q-icon
                :name="passwordVisible ? 'visibility_off' : 'visibility'"
                class="cursor-pointer"
                @click="passwordVisible = !passwordVisible"
              />
            </template>
          </q-input>

          <q-card-actions align="right" class="q-pa-none q-mt-md">
            <q-checkbox
              v-if="props.allowCaching"
              v-model="cachePassword"
              label="Save password for 10 minutes"
              :disable="props.isLoading"
              size="sm"
              class="text-caption"
            />
            <q-space />
            <my-q-btn
              flat
              label="Cancel"
              v-close-popup
              :disable="props.isLoading"
              @click="emit('cancel-password-request')"
            />
            <my-q-btn label="Confirm" color="primary" type="submit" :loading="props.isLoading" />
          </q-card-actions>
        </my-q-form>
      </q-card-section>
      <template v-if="props.showPasskeyOption">
        <q-card-section class="q-pt-none">
          <div class="row items-center q-mb-md">
            <q-separator class="col" />
            <span class="q-mx-sm text-grey-6 text-caption">or</span>
            <q-separator class="col" />
          </div>
          <my-q-btn
            class="full-width"
            label="Use passkey"
            color="primary"
            outline
            :loading="props.passkeyLoading"
            :disable="props.isLoading"
            @click="emit('passkey-requested')"
          />
        </q-card-section>
      </template>
    </my-q-card>
  </q-dialog>
</template>

<style scoped lang="scss">
.q-card {
  width: 500px;
}
</style>
