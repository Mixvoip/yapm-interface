<script setup lang="ts">
import CommandPalette from "components/CommandPalette.vue";
import TheCreateVaultDialog from "components/Vault/TheCreateVaultDialog.vue";
import VaultNav from "components/VaultNav.vue";
import { storeToRefs } from "pinia";
import { useAuthStore } from "stores/auth-store";
import { useVaultStore } from "stores/vault-store";
import { computed, ref } from "vue";
import { useRouter } from "vue-router";

/* ============ PROPS ============ */
const { search } = defineProps<{ search?: string }>();
/* ============ EMITS ============ */

/* ========= LOCAL SCOPE ========= */
const $router = useRouter();
const authStore = useAuthStore();
const { isAdmin, isGroupManager, username } = storeToRefs(authStore);
const { logout } = authStore;
const { privateVault } = storeToRefs(useVaultStore());

/* ============= REFS ============ */

const miniState = ref(true);
const passwordSearch = ref(search ?? "");
const showCreateVaultDialog = ref(false);
const showCommandPalette = ref(false);

const privateVaultId = computed(() => {
  return privateVault.value?.id ?? "";
});

const privateVaultName = computed(() => {
  return privateVault.value?.name ?? "";
});

const privateVaultIcon = computed(() => {
  return privateVault.value?.iconName ?? "folder_shared";
});

/* ============ HOOKS ============ */

/* =========== METHODS =========== */
function redirect(id: string) {
  void $router.push(`/vault/${id}`);
}
</script>

<template>
  <q-layout view="lHh lpR lFf">
    <!-- behavior="desktop" prevents the drawer from hiding at default breakpoints -->
    <q-drawer
      :model-value="true"
      :overlay="false"
      side="left"
      bordered
      :width="220"
      :mini="miniState"
      behavior="desktop"
      @click="miniState = false"
      class="column overflow-hidden"
    >
      <q-list>
        <q-item clickable @click.stop="miniState = !miniState" class="q-pa-sm">
          <q-item-section avatar class="items-center logo">
            <q-img src="/yapm.png" alt="logo" width="37px" height="37px" no-spinner no-transition />
            <div>
              <q-icon name="keyboard_double_arrow_right" size="sm" />
            </div>
          </q-item-section>
          <q-item-section>
            <div class="row items-center">
              <div>YAPM</div>
              <q-space />
              <q-icon name="keyboard_double_arrow_left" size="sm" />
            </div>
          </q-item-section>
          <q-tooltip anchor="center end" self="center start" :offset="[2, 0]">Toggle sidebar </q-tooltip>
        </q-item>
        <q-item :to="`/vault/${privateVaultId}`" active-class="bg-primary text-white" @click.stop class="q-pa-sm">
          <q-item-section avatar class="items-center">
            <q-icon :name="privateVaultIcon" size="sm" />
          </q-item-section>
          <q-item-section>
            <q-item-label class="ellipsis vault-name">{{ privateVaultName }}</q-item-label>
            <q-tooltip v-if="privateVaultName.length > 20">
              {{ privateVaultName }}
            </q-tooltip>
          </q-item-section>
          <q-tooltip v-if="miniState" anchor="center end" self="center start" :offset="[2, 0]">
            {{ privateVaultName }}
          </q-tooltip>
        </q-item>
        <q-item clickable @click.stop="showCommandPalette = true" class="q-pa-sm">
          <q-item-section avatar class="items-center">
            <q-icon name="search" size="sm" />
          </q-item-section>
          <q-item-section>
            <div>
              Search
              <kbd class="kbd-tag q-ml-sm">Ctrl + K</kbd>
            </div>
          </q-item-section>
          <q-tooltip v-if="miniState" anchor="center end" self="center start" :offset="[2, 0]">
            Search
            <kbd class="kbd-tag q-ml-sm">Ctrl + K</kbd>
          </q-tooltip>
        </q-item>
      </q-list>

      <VaultNav :mini-state="miniState" />
      <q-list>
        <q-item v-if="isAdmin" clickable class="q-pa-sm" @click.stop="showCreateVaultDialog = true">
          <q-item-section avatar class="items-center">
            <q-icon name="add" size="sm" color="secondary" />
          </q-item-section>
          <q-item-section class="text-secondary">Add a new vault</q-item-section>
          <q-tooltip v-if="miniState" anchor="center end" self="center start" :offset="[2, 0]">
            Add a new vault
          </q-tooltip>
        </q-item>
      </q-list>

      <q-space />

      <q-list>
        <q-item
          v-if="isAdmin"
          clickable
          to="/admin/users"
          active-class="bg-primary text-white"
          @click.stop
          class="q-pa-sm"
        >
          <q-item-section avatar class="items-center">
            <q-icon name="admin_panel_settings" size="sm" />
          </q-item-section>
          <q-item-section>Admin dashboard</q-item-section>
          <q-tooltip v-if="miniState" anchor="center end" self="center start" :offset="[2, 0]">
            Admin dashboard
          </q-tooltip>
        </q-item>

        <q-item
          v-if="isGroupManager && !isAdmin"
          clickable
          to="/group-management"
          active-class="bg-primary text-white"
          @click.stop
          class="q-pa-sm"
        >
          <q-item-section avatar class="items-center">
            <q-icon name="groups" size="sm" />
          </q-item-section>
          <q-item-section>Group management</q-item-section>
          <q-tooltip v-if="miniState" anchor="center end" self="center start" :offset="[2, 0]">
            Group management
          </q-tooltip>
        </q-item>

        <q-item clickable to="/my-shares" active-class="bg-primary text-white" @click.stop class="q-pa-sm">
          <q-item-section avatar class="items-center">
            <q-icon name="share" size="sm" />
          </q-item-section>
          <q-item-section>My shares</q-item-section>
          <q-tooltip v-if="miniState" anchor="center end" self="center start" :offset="[2, 0]"> My shares </q-tooltip>
        </q-item>

        <q-item clickable to="/settings" active-class="bg-primary text-white" @click.stop class="q-pa-sm">
          <q-item-section avatar class="items-center">
            <q-icon name="settings" size="sm" />
          </q-item-section>
          <q-item-section>Settings</q-item-section>
          <q-tooltip v-if="miniState" anchor="center end" self="center start" :offset="[2, 0]"> Settings </q-tooltip>
        </q-item>

        <q-item clickable class="q-pa-sm" @click.stop="logout('manual')">
          <q-item-section avatar class="items-center">
            <q-icon name="logout" color="negative" size="sm" />
          </q-item-section>
          <q-item-section>
            <q-item-label class="logout-label">
              <div class="text-grey-6 text-italic">Logged in as {{ username }}</div>
              <div class="text-negative">Logout</div>
            </q-item-label>
          </q-item-section>
          <q-tooltip v-if="miniState" anchor="center end" self="center start" :offset="[2, 0]" class="bg-negative">
            Logout
          </q-tooltip>
        </q-item>
      </q-list>
    </q-drawer>

    <q-page-container>
      <router-view />
    </q-page-container>

    <TheCreateVaultDialog v-model="showCreateVaultDialog" @vault-created="redirect" />
    <CommandPalette v-model="showCommandPalette" :initial-search="passwordSearch" />
  </q-layout>
</template>

<style scoped lang="scss">
:deep(.q-drawer--mini:not(:has(.q-item:hover)):hover) {
  background-color: $grey-2;
  cursor: e-resize;
  .logo {
    .q-img {
      display: none;
    }

    div:has(.q-icon) {
      display: flex;
    }
  }

  @media (prefers-color-scheme: dark) {
    background-color: rgba($grey-9, 0.4);
  }
}

.logo div:has(.q-icon) {
  align-items: center;
  display: none;
  height: 37px;
}

.logout-label .text-italic {
  margin-bottom: -3px;
}

.vault-name {
  max-width: 130px;
}

.kbd-tag {
  border: 1px solid rgba(0, 0, 0, 0.12);
  border-radius: 3px;
  padding: 2px 6px;
  font-family: monospace;
  font-size: 11px;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);
  line-height: 1;
}

.body--dark {
  .kbd-tag {
    background: rgba(255, 255, 255, 0.05);
    border-color: rgba(255, 255, 255, 0.12);
    color: #bbb;
  }
}
</style>
