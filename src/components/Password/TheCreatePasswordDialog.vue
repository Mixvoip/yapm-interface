<script setup lang="ts">
import PermissionSelect from "components/PermissionSelect.vue";
import UrlInput from "components/UrlInput.vue";
import { useQuasar, type ValidationRule } from "quasar";
import { PasswordField } from "src/enums/PasswordField";
import { handleGenericAxiosError } from "src/functions/handle-generic-axios-error";
import { requiredRule } from "src/functions/validation-rules/required-rule";
import PasswordService from "src/services/PasswordService";
import type { FolderWithGroups } from "src/types/Folder/FolderWithGroups";
import type { CreatePasswordRequest } from "src/types/Requests/Password/CreatePasswordRequest";
import type { RequestPasswordGroupPermission } from "src/types/Requests/Password/RequestPasswordGroupPermission";
import type { UserPermissionDto } from "src/types/Requests/User/UserPermissionDto";
import { encryptionService } from "src/utils/encryption";
import { useVaultStore } from "stores/vault-store";
import { ref } from "vue";

/* ============ PROPS ============ */

const modelValue = defineModel<boolean>({ required: true });
const { vaultId, folder } = defineProps<{
  vaultId: string;
  folder?: FolderWithGroups;
}>();

/* ============ EMITS ============ */

const emit = defineEmits<{ passwordCreated: [id: string] }>();

/* ========= LOCAL SCOPE ========= */

const { notify } = useQuasar();
const { getVault } = useVaultStore();

/* ============= REFS ============ */

const form = ref<CreatePasswordRequest>({
  title: "",
  encryptedPassword: { encryptedData: "", nonce: "", clientPublicKey: "" },
  target: null,
  description: null,
  externalId: null,
  location: null,
  vaultId: vaultId,
  groups: [],
  userPermissions: [],
});

const loading = ref(false);
const username = ref<string | null>(null);
const password = ref<string | null>(null);
const externalIdRules = ref<ValidationRule[]>([]);
const locationRules = ref<ValidationRule[]>([]);
const targetRules = ref<ValidationRule[]>([]);
const groups = ref<RequestPasswordGroupPermission[]>([]);
const userPermissions = ref<UserPermissionDto[]>([]);

/* ============ HOOKS ============ */

/* =========== METHODS =========== */

async function submit() {
  if (password.value === null) {
    return;
  }
  loading.value = true;

  try {
    if (username.value !== null && username.value !== "") {
      form.value.encryptedUsername = await encryptionService.encryptForServer(username.value);
    }

    form.value.encryptedPassword = await encryptionService.encryptForServer(password.value);
    form.value.groups = groups.value;
    form.value.userPermissions = userPermissions.value.length > 0 ? userPermissions.value : undefined;
    const res = await PasswordService.createPassword(form.value);
    const createdPasswordId = res.data.id;
    notify({ type: "positive", message: "Password created successfully", position: "top" });
    modelValue.value = false;
    emit("passwordCreated", createdPasswordId);
    window.dispatchEvent(new CustomEvent("vault:reload"));
  } catch (err) {
    handleGenericAxiosError(err);
  } finally {
    loading.value = false;
  }
}

function beforeShow() {
  const vault = getVault(vaultId);
  form.value.vaultId = vaultId;

  if (folder !== undefined) {
    form.value.folderId = folder.id;

    if (vault !== undefined && !vault.private) {
      groups.value = folder.groups
        .filter((group) => !group.partial)
        .map((group) => ({
          groupId: group.id,
          canWrite: group.canWrite,
        }));

      // Inherit user permissions from folder
      userPermissions.value = (folder.users ?? [])
        .filter((user) => !user.partial)
        .map((user) => ({
          userId: user.id,
          canWrite: user.canWrite,
        }));
    }
  } else if (vault !== undefined && !vault.private) {
    groups.value = vault.groups
      .filter((group) => !group.partial)
      .map((group) => ({
        groupId: group.id,
        canWrite: group.canWrite,
      }));

    // Inherit user permissions from vault
    userPermissions.value = (vault.users ?? [])
      .filter((user) => !user.partial)
      .map((user) => ({
        userId: user.id,
        canWrite: user.canWrite,
      }));
  }

  externalIdRules.value = [];
  locationRules.value = [];
  targetRules.value = [];

  if (vault?.mandatoryPasswordFields !== null) {
    if (vault?.mandatoryPasswordFields.includes(PasswordField.ExternalId)) {
      externalIdRules.value = [requiredRule];
      // Prefill from parent folder if available
      if (folder?.externalId !== undefined && folder.externalId !== null) {
        form.value.externalId = folder.externalId;
      }
    }

    if (vault?.mandatoryPasswordFields.includes(PasswordField.Target)) {
      targetRules.value = [requiredRule];
    }

    if (vault?.mandatoryPasswordFields.includes(PasswordField.Location)) {
      locationRules.value = [requiredRule];
    }
  }
}

function onHide() {
  form.value = {
    title: "",
    encryptedPassword: { encryptedData: "", nonce: "", clientPublicKey: "" },
    target: null,
    description: null,
    externalId: null,
    location: null,
    vaultId: vaultId,
    groups: [],
    userPermissions: [],
  };

  password.value = null;
  username.value = null;
  groups.value = [];
  userPermissions.value = [];
}
</script>

<template>
  <q-dialog v-model="modelValue" @before-show="beforeShow" @hide="onHide">
    <my-q-card>
      <q-card-section>
        <h6>Create a new password</h6>
      </q-card-section>
      <q-card-section>
        <my-q-form @submit.prevent="submit">
          <div class="row q-col-gutter-sm">
            <q-input
              v-model="form.title"
              label="Title"
              filled
              lazy-rules="ondemand"
              :rules="[requiredRule]"
              maxlength="255"
              autofocus
              class="col-12"
            />

            <q-input
              v-model="username"
              label="Username"
              filled
              type="text"
              maxlength="255"
              bottom-slots
              class="col-6"
            />

            <q-input
              v-model="password"
              label="Password"
              filled
              type="password"
              lazy-rules="ondemand"
              :rules="[requiredRule]"
              class="col-6"
            />

            <UrlInput
              v-model="form.target"
              :rules="targetRules"
              lazy-rules="ondemand"
              bottom-slots
              filled
              class="col-12"
            />

            <q-input
              v-model="form.externalId"
              label="External id"
              type="text"
              lazy-rules="ondemand"
              :rules="externalIdRules"
              filled
              maxlength="255"
              bottom-slots
              class="col-6"
            />

            <q-input
              v-model="form.location"
              label="Location"
              filled
              lazy-rules="ondemand"
              :rules="locationRules"
              maxlength="255"
              bottom-slots
              class="col-6"
            />

            <div class="q-mb-lg col-12">
              <q-editor
                :model-value="form.description ?? ''"
                placeholder="Add a description"
                @update:model-value="form.description = $event"
              />
            </div>

            <PermissionSelect
              v-if="!getVault(vaultId)?.private"
              v-model:groups="groups"
              v-model:users="userPermissions"
              :loading="loading"
              require-at-least-one-group-or-user
              require-at-least-one-write
              class="col-12"
            />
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
  width: 700px;
}

.flex-row {
  display: flex;
  flex-direction: row;
  align-items: center;
}
</style>
