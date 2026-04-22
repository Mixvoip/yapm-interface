<script setup lang="ts">
import { AxiosError } from "axios";
import PasswordConfirmationDialog from "components/Auth/PasswordConfirmationDialog.vue";
import PasskeyRegistrationDialog from "components/WebAuthn/PasskeyRegistrationDialog.vue";
import { Notify } from "quasar";
import { useWebAuthn } from "src/composables/useWebAuthn";
import { handleGenericAxiosError } from "src/functions/handle-generic-axios-error";
import { NOTIFICATION_POSITION } from "src/utils/notification-defaults";
import { isWebAuthnSupported } from "src/utils/webauthn";
import { onMounted, ref } from "vue";

/* ============ PROPS ============ */

/* ============ EMITS ============ */

/* ========= LOCAL SCOPE ========= */

const webAuthn = useWebAuthn();

/* ============= REFS ============ */

const showRegistrationDialog = ref(false);
const showPasswordDialog = ref(false);
const passwordDialogLoading = ref(false);
const passwordDialogTitle = ref("");
const passwordDialogSubtitle = ref("");
const supported = ref(false);
const confirmingDeleteId = ref<string | null>(null);
const editingId = ref<string | null>(null);
const editingCacheOnUse = ref(true);
const pendingAction = ref<((password: string) => Promise<void>) | null>(null);

/* ============ HOOKS ============ */

onMounted(async () => {
  supported.value = isWebAuthnSupported();
  if (supported.value) {
    await webAuthn.loadCredentials();
  }
});

/* =========== METHODS =========== */

function handleRegistrationSubmit(data: { name: string; cacheOnUse: boolean }) {
  showRegistrationDialog.value = false;

  passwordDialogTitle.value = "Register Passkey";
  passwordDialogSubtitle.value = "Enter your master password to register a new passkey";
  pendingAction.value = async (password: string) => {
    await webAuthn.registerPasskey(password, data.name, data.cacheOnUse);
  };
  showPasswordDialog.value = true;
}

function startEdit(id: string, cacheOnUse: boolean) {
  editingId.value = id;
  editingCacheOnUse.value = cacheOnUse;
}

function cancelEdit() {
  editingId.value = null;
}

async function saveEdit(id: string) {
  try {
    await webAuthn.toggleCacheOnUse(id, editingCacheOnUse.value);
    editingId.value = null;
  } catch (error) {
    handleGenericAxiosError(error as AxiosError);
  }
}

function onDeleteClick(id: string) {
  if (confirmingDeleteId.value === id) {
    confirmingDeleteId.value = null;

    passwordDialogTitle.value = "Delete Passkey";
    passwordDialogSubtitle.value = "Enter your master password to delete this passkey";
    pendingAction.value = async (password: string) => {
      await webAuthn.deleteCredential(id, password);
    };
    showPasswordDialog.value = true;
  } else {
    confirmingDeleteId.value = id;
    setTimeout(() => {
      if (confirmingDeleteId.value === id) {
        confirmingDeleteId.value = null;
      }
    }, 3000);
  }
}

async function handlePasswordEntered(data: { password: string; shouldCache: boolean }) {
  if (!pendingAction.value) return;

  passwordDialogLoading.value = true;

  try {
    await pendingAction.value(data.password);
    showPasswordDialog.value = false;
    pendingAction.value = null;
  } catch (error) {
    if (error instanceof AxiosError) {
      if (error.response?.status === 401) {
        Notify.create({
          type: "negative",
          message: error.response?.data.message || "Invalid master password.",
          position: NOTIFICATION_POSITION,
        });
      } else {
        handleGenericAxiosError(error);
        showPasswordDialog.value = false;
        pendingAction.value = null;
      }
    } else if (error instanceof DOMException && error.name === "NotAllowedError") {
      // User cancelled the passkey prompt during registration — keep dialog closed
      showPasswordDialog.value = false;
      pendingAction.value = null;
    } else if (error instanceof Error) {
      Notify.create({
        type: "negative",
        message: error.message,
        position: NOTIFICATION_POSITION,
      });
    }
  } finally {
    passwordDialogLoading.value = false;
  }
}

function handlePasswordDialogCancel() {
  pendingAction.value = null;
}

function formatDate(dateString: string | null): string {
  if (!dateString) return "Never";
  return dateString.replace("T", " ").replace(/\+.*$/, "");
}
</script>

<template>
  <my-q-card flat>
    <q-card-section>
      <div class="row items-center justify-between q-mb-sm">
        <div class="text-h6">Passkeys</div>
        <my-q-btn
          v-if="supported"
          label="Register new passkey"
          icon="add"
          color="primary"
          flat
          dense
          @click="showRegistrationDialog = true"
        />
      </div>
      <div class="text-caption text-grey-7">
        Use passkeys instead of your master password for quick and secure access. Passkeys work with security keys
        (YubiKey), Touch ID, Face ID, and more.
      </div>
    </q-card-section>

    <q-card-section v-if="!supported" class="q-pt-none">
      <q-banner rounded class="bg-warning text-dark">
        <template #avatar>
          <q-icon name="warning" />
        </template>
        Your browser does not support passkeys (WebAuthn).
      </q-banner>
    </q-card-section>

    <template v-if="supported">
      <q-card-section v-if="webAuthn.registeredCredentials.value.length === 0" class="q-pt-none">
        <div class="text-body2 text-grey-6">No passkeys registered yet.</div>
      </q-card-section>

      <q-card-section v-else class="q-pt-none">
        <q-list separator>
          <q-item v-for="cred in webAuthn.registeredCredentials.value" :key="cred.id">
            <q-item-section>
              <q-item-label>{{ cred.name }}</q-item-label>
              <q-item-label caption>
                Created {{ formatDate(cred.createdAt) }}
                <span v-if="cred.lastUsedAt"> &middot; Last used {{ formatDate(cred.lastUsedAt) }}</span>
              </q-item-label>
              <q-item-label v-if="editingId === cred.id" class="q-mt-xs">
                <q-toggle v-model="editingCacheOnUse" dense size="sm" label="Remember for 10 minutes" />
              </q-item-label>
              <q-item-label v-else caption> Caching {{ cred.cacheOnUse ? "enabled" : "disabled" }} </q-item-label>
            </q-item-section>
            <q-item-section side>
              <div class="row q-gutter-xs">
                <template v-if="editingId === cred.id">
                  <my-q-btn flat round dense icon="check" size="sm" color="positive" @click="saveEdit(cred.id)">
                    <q-tooltip>Save</q-tooltip>
                  </my-q-btn>
                  <my-q-btn flat round dense icon="close" size="sm" @click="cancelEdit">
                    <q-tooltip>Cancel</q-tooltip>
                  </my-q-btn>
                </template>
                <template v-else>
                  <my-q-btn flat round dense icon="edit" size="sm" @click="startEdit(cred.id, cred.cacheOnUse)">
                    <q-tooltip>Edit</q-tooltip>
                  </my-q-btn>
                  <my-q-btn
                    flat
                    round
                    dense
                    icon="delete"
                    size="sm"
                    :color="confirmingDeleteId === cred.id ? 'warning' : 'negative'"
                    @click="onDeleteClick(cred.id)"
                  >
                    <q-tooltip>{{ confirmingDeleteId === cred.id ? "Click again to confirm" : "Delete" }}</q-tooltip>
                  </my-q-btn>
                </template>
              </div>
            </q-item-section>
          </q-item>
        </q-list>
      </q-card-section>
    </template>
  </my-q-card>

  <PasswordConfirmationDialog
    v-model="showPasswordDialog"
    :title="passwordDialogTitle"
    :subtitle="passwordDialogSubtitle"
    :is-loading="passwordDialogLoading"
    :allow-caching="false"
    @password-entered="handlePasswordEntered"
    @cancel-password-request="handlePasswordDialogCancel"
  />

  <PasskeyRegistrationDialog v-model="showRegistrationDialog" @submit="handleRegistrationSubmit" />
</template>
