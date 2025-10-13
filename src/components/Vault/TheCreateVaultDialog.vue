<script setup lang="ts">
import GroupPermissionSelect from "components/GroupPermissionSelect.vue";
import IconPicker from "components/IconPicker.vue";
import { folderFieldOptions, passwordFieldOptions } from "components/Vault/mandatory-field-options";
import { useQuasar } from "quasar";
import { handleGenericAxiosError } from "src/functions/handle-generic-axios-error";
import { max128CharsRule } from "src/functions/validation-rules/max-128-chars-rule";
import { requiredRule } from "src/functions/validation-rules/required-rule";
import VaultService from "src/services/VaultService";
import type { CreateVaultRequest } from "src/types/Requests/Vault/CreateVaultRequest";
import { ref } from "vue";

/* ============ PROPS ============ */

const modelValue = defineModel<boolean>({ required: true });

/* ============ EMITS ============ */

const emit = defineEmits<{ vaultCreated: [id: string] }>();

/* ========= LOCAL SCOPE ========= */

const { notify } = useQuasar();

/* ============= REFS ============ */

const form = ref<CreateVaultRequest>({
  name: "",
  groups: [],
  mandatoryFolderFields: [],
  mandatoryPasswordFields: [],
  iconName: "folder",
  allowPasswordsAtRoot: true,
});

const loading = ref(false);

/* ============ HOOKS ============ */

/* =========== METHODS =========== */

async function submit() {
  loading.value = true;

  try {
    const res = await VaultService.createVault(form.value);
    const createdVaultId = res.data.id;

    notify({
      type: "positive",
      message: "Vault created successfully",
      position: "top",
    });
    modelValue.value = false;
    emit("vaultCreated", createdVaultId);
    window.dispatchEvent(new CustomEvent("vault:reload"));
  } catch (err) {
    handleGenericAxiosError(err);
  } finally {
    loading.value = false;
  }
}

function onHide() {
  form.value = {
    name: "",
    groups: [],
    mandatoryFolderFields: [],
    mandatoryPasswordFields: [],
    iconName: "folder",
    allowPasswordsAtRoot: true,
  };
}
</script>

<template>
  <q-dialog v-model="modelValue" @hide="onHide">
    <my-q-card>
      <q-card-section>
        <h6>Create a new vault</h6>
      </q-card-section>

      <q-card-section>
        <my-q-form @submit.prevent="submit" class="q-gutter-sm">
          <q-input
            v-model="form.name"
            autofocus
            label="Name"
            type="text"
            lazy-rules="ondemand"
            :rules="[requiredRule, max128CharsRule]"
            maxlength="128"
            filled
            counter
          />

          <q-select
            v-model="form.mandatoryPasswordFields"
            :options="passwordFieldOptions"
            multiple
            emit-value
            map-options
            use-chips
            bottom-slots
            filled
            label="Mandatory password fields"
          />

          <q-select
            v-model="form.mandatoryFolderFields"
            :options="folderFieldOptions"
            multiple
            emit-value
            map-options
            use-chips
            bottom-slots
            filled
            label="Mandatory folder fields"
          />

          <IconPicker v-model="form.iconName" class="q-mb-lg" />

          <GroupPermissionSelect v-model="form.groups" require-at-least-one-group require-at-least-one-write />

          <q-toggle v-model="form.allowPasswordsAtRoot" label="Allow passwords at the root of the vault" />

          <q-card-actions align="right">
            <my-q-btn v-close-popup flat label="Cancel" />
            <my-q-btn label="Create" type="submit" color="primary" :loading="loading" />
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
