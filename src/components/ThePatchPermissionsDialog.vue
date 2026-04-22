<script setup lang="ts">
import PasswordConfirmationDialog from "components/Auth/PasswordConfirmationDialog.vue";
import PermissionSelect from "components/PermissionSelect.vue";
import { type EntityType, useEntityPermissions } from "src/composables/useEntityPermissions";
import type { GroupPermission } from "src/types/Group/GroupPermission";
import { hasPartial } from "src/types/Group/guards";
import type { RequestGroupPermission } from "src/types/Requests/Group/RequestGroupPermission";
import type { RequestUserPermission } from "src/types/Requests/User/RequestUserPermission";
import type { UserShare } from "src/types/User/UserShare";
import { computed, ref } from "vue";

export interface EntityPermissionProps {
  entityType: EntityType;
  entityId: string;
  entityTitle: string;
  initialGroups: GroupPermission[];
  initialUsers?: UserShare[];
  showCascade?: boolean;
}

/* ============ PROPS ============ */
const modelValue = defineModel<boolean>({ required: true });

const props = withDefaults(defineProps<EntityPermissionProps>(), {
  initialUsers: () => [],
  showCascade: false,
});

/* ============ EMITS ============ */
const emit = defineEmits<{
  "permissions-updated": [];
}>();

/* ========= LOCAL SCOPE ========= */
const { updateEntityPermissions, passwordAccess } = useEntityPermissions();

/* ============= REFS ============ */
const loading = ref(false);
const groups = ref<RequestGroupPermission[]>([]);
const users = ref<RequestUserPermission[]>([]);
const cascade = ref(false);
const permissionSelectRef = ref<InstanceType<typeof PermissionSelect> | null>(null);

/* ============ COMPUTED ============ */
const entityTypeLabel = computed(() => {
  switch (props.entityType) {
    case "password":
      return "Password";
    case "folder":
      return "Folder";
    case "vault":
      return "Vault";
    default:
      return "Entity";
  }
});

const dialogTitle = computed(() => `Edit ${entityTypeLabel.value.toLowerCase()} permissions`);

const isNoOp = computed(() => {
  const initialG = initialNormalisedGroups.value;
  const currentG = groups.value;
  const initialU = initialNormalisedUsers.value;
  const currentU = users.value;

  const sameGroups =
    initialG.length === currentG.length && initialG.every((ig) => currentG.some((cg) => sameGroupReq(ig, cg)));

  const sameUsers =
    initialU.length === currentU.length && initialU.every((iu) => currentU.some((cu) => sameUserReq(iu, cu)));

  return sameGroups && sameUsers && !cascade.value;
});

const initialNormalisedGroups = computed((): RequestGroupPermission[] => {
  return props.initialGroups.map(toGroupRequest);
});

const initialNormalisedUsers = computed((): RequestUserPermission[] => {
  return props.initialUsers.map(toUserRequest);
});

const isValid = computed(() => {
  return permissionSelectRef.value?.isValid ?? true;
});

/* =========== METHODS =========== */
function sameGroupReq(a: RequestGroupPermission, b: RequestGroupPermission) {
  const aP = "partial" in a ? a.partial : undefined;
  const bP = "partial" in b ? b.partial : undefined;
  return a.groupId === b.groupId && a.canWrite === b.canWrite && aP === bP;
}

function sameUserReq(a: RequestUserPermission, b: RequestUserPermission) {
  const aP = "partial" in a ? a.partial : undefined;
  const bP = "partial" in b ? b.partial : undefined;
  return a.userId === b.userId && a.canWrite === b.canWrite && aP === bP;
}

function toGroupRequest(g: GroupPermission): RequestGroupPermission {
  if (props.entityType === "password") {
    return { groupId: g.id, canWrite: g.canWrite };
  }

  if ((props.entityType === "folder" || props.entityType === "vault") && hasPartial(g)) {
    return { groupId: g.id, canWrite: g.canWrite, partial: g.partial };
  }

  throw new Error("Invalid entity type");
}

function toUserRequest(u: UserShare): RequestUserPermission {
  if (props.entityType === "password") {
    return { userId: u.id, canWrite: u.canWrite };
  }

  if (props.entityType === "folder" || props.entityType === "vault") {
    return { userId: u.id, canWrite: u.canWrite, partial: u.partial ?? false };
  }

  throw new Error("Invalid entity type");
}

function resetState() {
  groups.value = [...initialNormalisedGroups.value];
  users.value = [...initialNormalisedUsers.value];
  cascade.value = false;
}

async function handleSave() {
  if (isNoOp.value) {
    modelValue.value = false;
    return;
  }

  if (!isValid.value) {
    return;
  }

  loading.value = true;

  try {
    await updateEntityPermissions(
      props.entityType,
      props.entityId,
      props.entityTitle,
      groups.value,
      users.value,
      props.showCascade ? cascade.value : undefined,
      {
        onSuccess: () => {
          modelValue.value = false;
          emit("permissions-updated");
          window.dispatchEvent(new CustomEvent("vault:reload"));
        },
        onError: (error) => {
          console.error(`Failed to update ${props.entityType} permissions:`, error);
        },
      }
    );
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <q-dialog v-model="modelValue" @before-show="resetState" @before-hide="resetState">
    <my-q-card>
      <q-card-section>
        <h6>
          {{ dialogTitle }} <strong>{{ props.entityTitle }}</strong>
        </h6>
      </q-card-section>

      <q-card-section>
        <my-q-form @submit.prevent="handleSave">
          <PermissionSelect
            ref="permissionSelectRef"
            v-model:groups="groups"
            v-model:users="users"
            :entity-type="props.entityType"
            :require-at-least-one-group-or-user="props.entityType !== 'vault'"
            :require-at-least-one-write="true"
            :require-at-least-two-users-if-no-groups="props.entityType === 'vault'"
            inline
          />

          <!-- Cascade option for folders and vaults -->
          <div v-if="props.showCascade" class="q-mt-md">
            <q-toggle v-model="cascade" label="Apply to all child items" :disable="loading" />
            <div class="text-caption q-mt-xs">
              When enabled, these permissions will be applied to all passwords and subfolders within this
              {{ entityTypeLabel.toLowerCase() }}. <br /><strong>Note:</strong> This operation may take some time for
              large {{ entityTypeLabel.toLowerCase() }}s and will run in the background.
            </div>
          </div>

          <q-card-actions align="right" class="q-pa-md">
            <my-q-btn v-close-popup flat label="Close" :disable="loading" />
            <my-q-btn label="Save" color="primary" type="submit" :loading="loading" :disable="!isValid" />
          </q-card-actions>
        </my-q-form>
      </q-card-section>
    </my-q-card>
  </q-dialog>

  <PasswordConfirmationDialog
    v-model="passwordAccess.isDialogOpen.value"
    :title="passwordAccess.dialogTitle.value"
    :subtitle="passwordAccess.dialogSubtitle.value"
    :is-loading="passwordAccess.isLoading.value"
    :allow-caching="passwordAccess.dialogAllowCaching.value"
    :show-passkey-option="passwordAccess.showPasskeyOption.value"
    :passkey-loading="passwordAccess.passkeyLoading.value"
    @password-entered="passwordAccess.handlePasswordEntered"
    @passkey-requested="passwordAccess.handlePasskeyRequested"
    @cancel-password-request="loading = false"
  />
</template>

<style scoped lang="scss">
.q-card {
  width: 900px;
  max-width: 95vw;
}
</style>
