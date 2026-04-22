<script setup lang="ts">
import IconPicker from "components/IconPicker.vue";
import PermissionSelect from "components/PermissionSelect.vue";
import { folderFieldOptions, passwordFieldOptions } from "components/Vault/mandatory-field-options";
import { useQuasar } from "quasar";
import { handleGenericAxiosError } from "src/functions/handle-generic-axios-error";
import { max128CharsRule } from "src/functions/validation-rules/max-128-chars-rule";
import { requiredRule } from "src/functions/validation-rules/required-rule";
import VaultService from "src/services/VaultService";
import type { UserPermissionDto } from "src/types/Requests/User/UserPermissionDto";
import type { CreateVaultRequest } from "src/types/Requests/Vault/CreateVaultRequest";
import type { RequestCreateVaultGroupPermission } from "src/types/Requests/Vault/RequestCreateVaultGroupPermission";
import { NOTIFICATION_POSITION } from "src/utils/notification-defaults";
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
  description: null,
  allowPasswordsAtRoot: true,
  userPermissions: [],
});

const loading = ref(false);
const groups = ref<RequestCreateVaultGroupPermission[]>([]);
const userPermissions = ref<UserPermissionDto[]>([]);

/* ============ HOOKS ============ */

/* =========== METHODS =========== */

async function submit() {
  loading.value = true;

  try {
    form.value.groups = groups.value.length > 0 ? groups.value : undefined;
    form.value.userPermissions = userPermissions.value.length > 0 ? userPermissions.value : undefined;
    const res = await VaultService.createVault(form.value);
    const createdVaultId = res.data.id;

    notify({
      type: "positive",
      message: "Vault created successfully",
      position: NOTIFICATION_POSITION,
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
    description: null,
    allowPasswordsAtRoot: true,
    userPermissions: [],
  };
  groups.value = [];
  userPermissions.value = [];
}
</script>

<template>
  <q-dialog v-model="modelValue" @hide="onHide">
    <my-q-card>
      <q-card-section>
        <h6>Create a new vault</h6>
      </q-card-section>

      <q-card-section>
        <my-q-form @submit.prevent="submit">
          <div class="row q-col-gutter-md">
            <!-- Left column: Basic fields and Description -->
            <div class="col-12 col-md-6 left-column">
              <div class="column q-gutter-sm">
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
                  bottom-slots
                />

                <IconPicker v-model="form.iconName" />

                <q-select
                  v-model="form.mandatoryPasswordFields"
                  :options="passwordFieldOptions"
                  multiple
                  emit-value
                  map-options
                  use-chips
                  filled
                  label="Mandatory password fields"
                  bottom-slots
                />

                <q-select
                  v-model="form.mandatoryFolderFields"
                  :options="folderFieldOptions"
                  multiple
                  emit-value
                  map-options
                  use-chips
                  filled
                  label="Mandatory folder fields"
                  bottom-slots
                />

                <q-toggle v-model="form.allowPasswordsAtRoot" label="Allow passwords at the root of the vault" />

                <q-editor
                  :model-value="form.description ?? ''"
                  placeholder="Add a description"
                  @update:model-value="form.description = $event"
                />
              </div>
            </div>

            <!-- Right column: Permissions -->
            <div class="col-12 col-md-6">
              <PermissionSelect
                v-model:groups="groups"
                v-model:users="userPermissions"
                entity-type="vault"
                require-at-least-one-write
                require-at-least-two-users-if-no-groups
              />
            </div>
          </div>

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
  width: 1000px;
  max-width: 95vw;
}

.left-column {
  overflow: hidden;
}

:deep(.q-editor__content) {
  overflow-wrap: break-word;
  word-break: break-word;
  max-height: 10em;
  overflow-y: auto;
}
</style>
