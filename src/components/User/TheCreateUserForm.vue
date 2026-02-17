<script setup lang="ts">
import { useQuasar } from "quasar";
import { handleGenericAxiosError } from "src/functions/handle-generic-axios-error";
import { max180CharsRule } from "src/functions/validation-rules/max-180-chars-rule";
import { requiredRule } from "src/functions/validation-rules/required-rule";
import UserService from "src/services/UserService";
import type { CreateUserRequest } from "src/types/Requests/User/CreateUserRequest";
import { NOTIFICATION_POSITION } from "src/utils/notification-defaults";
import { ref } from "vue";

/* ============ PROPS ============ */

/* ============ EMITS ============ */

const emit = defineEmits<{ success: [] }>();

/* ========= LOCAL SCOPE ========= */

const { notify } = useQuasar();

const emailRule = (val: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val) || "Invalid email";

/* ============= REFS ============ */

const form = ref<CreateUserRequest>({
  email: "",
  username: "",
  admin: false,
});

const loading = ref(false);

/* ============ HOOKS ============ */

/* =========== METHODS =========== */

async function submit() {
  loading.value = true;

  try {
    await UserService.createUser(form.value);
    notify({ type: "positive", message: "User created successfully", position: NOTIFICATION_POSITION });
    emit("success");
  } catch (err) {
    handleGenericAxiosError(err);
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <my-q-card>
    <q-card-section>
      <h6>Create a new user</h6>
    </q-card-section>
    <q-card-section>
      <my-q-form @submit.prevent="submit" class="q-gutter-y-sm">
        <q-input
          v-model="form.email"
          autofocus
          label="Email"
          type="email"
          lazy-rules="ondemand"
          :rules="[requiredRule, emailRule, max180CharsRule]"
          maxlength="180"
          counter
          filled
        />
        <q-input
          v-model="form.username"
          label="Username"
          lazy-rules="ondemand"
          :rules="[requiredRule, max180CharsRule]"
          maxlength="180"
          counter
          filled
        />

        <q-toggle v-model="form.admin" label="Is admin?" />

        <q-card-actions align="right">
          <slot name="append-action"></slot>
          <my-q-btn label="Create" type="submit" color="primary" :loading="loading" />
        </q-card-actions>
      </my-q-form>
    </q-card-section>
  </my-q-card>
</template>

<style scoped lang="scss">
.q-card {
  width: 400px;
}
</style>
