<template>
  <router-view />
</template>

<script setup lang="ts">
import { Notify } from "quasar";
import { encryptionService } from "src/utils/encryption";
import { NOTIFICATION_POSITION } from "src/utils/notification-defaults";
import { useAuthStore } from "stores/auth-store";
import { onMounted } from "vue";
import { useRouter } from "vue-router";

const $router = useRouter();
const auth = useAuthStore();

onMounted(async () => {
  // Restore tokens from localStorage on app startup
  await auth.loadStorage();

  // Initialize encryption service
  try {
    await encryptionService.init();
  } catch (err) {
    console.error(err);
  }

  //Listen for logout event and redirect
  window.addEventListener("auth:logout", (e: Event) => {
    const event = e as CustomEvent;
    if (event.detail?.reason === "expired") {
      Notify.create({
        message: "Your session has expired. Please login again.",
        type: "warning",
        position: NOTIFICATION_POSITION,
      });
    } else if (event.detail?.reason === "manual") {
      Notify.create({
        message: "You have been logged out.",
        type: "success",
        position: NOTIFICATION_POSITION,
      });
    }

    void $router.push("/login");
  });
});
</script>
