<script setup lang="ts">
import PasswordConfirmationDialog from "components/Auth/PasswordConfirmationDialog.vue";
import GroupPermissionSelect from "components/GroupPermissionSelect.vue";
import { type EntityType, useEntityPermissions } from "src/composables/useEntityPermissions";
import type { GroupPermission } from "src/types/Group/GroupPermission";
import { hasPartial } from "src/types/Group/guards";
import type { RequestGroupPermission } from "src/types/Requests/Group/RequestGroupPermission";
import { computed, ref } from "vue";

export interface EntityPermissionProps {
  entityType: EntityType;
  entityId: string;
  entityTitle: string;
  initialGroups: GroupPermission[];
  showCascade?: boolean;
}

/* ============ PROPS ============ */
const modelValue = defineModel<boolean>({ required: true });

const props = withDefaults(defineProps<EntityPermissionProps>(), {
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
const cascade = ref(false);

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
  const initial = initialNormalisedGroups.value;
  const current = groups.value;

  const sameGroups = initial.length === current.length && initial.every((ig) => current.some((cg) => sameReq(ig, cg)));

  return sameGroups && !cascade.value;
});

const initialNormalisedGroups = computed((): RequestGroupPermission[] => {
  return props.initialGroups.map(toRequest);
});

/* =========== METHODS =========== */
function sameReq(a: RequestGroupPermission, b: RequestGroupPermission) {
  const aP = "partial" in a ? a.partial : undefined;
  const bP = "partial" in b ? b.partial : undefined;
  return a.groupId === b.groupId && a.canWrite === b.canWrite && aP === bP;
}

function toRequest(g: GroupPermission): RequestGroupPermission {
  if (props.entityType === "password") {
    return { groupId: g.id, canWrite: g.canWrite };
  }

  if ((props.entityType === "folder" || props.entityType === "vault") && hasPartial(g)) {
    return { groupId: g.id, canWrite: g.canWrite, partial: g.partial };
  }

  throw new Error("Invalid entity type");
}

function resetState() {
  groups.value = [...initialNormalisedGroups.value];
  cascade.value = false;
}

async function handleSave() {
  if (isNoOp.value) {
    modelValue.value = false;
    return;
  }

  loading.value = true;

  try {
    await updateEntityPermissions(
      props.entityType,
      props.entityId,
      props.entityTitle,
      groups.value,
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
          <GroupPermissionSelect
            v-model="groups"
            :require-at-least-one-group="true"
            :require-at-least-one-write="true"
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
            <my-q-btn label="Save" color="primary" type="submit" :loading="loading" />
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
    @password-entered="passwordAccess.handlePasswordEntered"
    @cancel-password-request="loading = false"
  />
</template>

<style scoped lang="scss">
.q-card {
  width: 600px;
}
</style>
