<script setup lang="ts">
import { Notify } from "quasar";
import { useTotpTimer } from "src/composables/useTotpTimer";
import type { TotpConfig } from "src/types/Totp/TotpConfig";
import { NOTIFICATION_POSITION } from "src/utils/notification-defaults";
import { generateTotpCode } from "src/utils/totp";
import { computed, onMounted, ref, watch } from "vue";

/* ============ PROPS ============ */

const props = defineProps<{
  totpConfig: TotpConfig;
}>();

/* ============ EMITS ============ */

const emit = defineEmits<{
  close: [];
}>();

/* ========= LOCAL SCOPE ========= */

const timer = useTotpTimer(() => props.totpConfig.period);

/* ============= REFS ============ */

const currentCode = ref("");

const progressColor = computed(() => {
  if (timer.remaining.value <= 5) return "negative";
  if (timer.remaining.value <= 10) return "warning";
  return "primary";
});

/* ============ HOOKS ============ */

onMounted(() => {
  currentCode.value = generateTotpCode(props.totpConfig);
  timer.start();
});

watch(timer.remaining, (newVal, oldVal) => {
  if (newVal > oldVal) {
    currentCode.value = generateTotpCode(props.totpConfig);
  }
});

/* =========== METHODS =========== */

async function copyCode() {
  try {
    await navigator.clipboard.writeText(currentCode.value);
    Notify.create({
      type: "positive",
      message: "TOTP code copied to clipboard",
      position: NOTIFICATION_POSITION,
      timeout: 2000,
    });
  } catch {
    Notify.create({
      type: "negative",
      message: "Failed to copy TOTP code",
      position: NOTIFICATION_POSITION,
    });
  }
}

function handleClose() {
  timer.stop();
  emit("close");
}
</script>

<template>
  <div class="totp-display">
    <div class="row items-center q-gutter-md">
      <div class="totp-code-wrapper">
        <div class="totp-code">{{ currentCode }}</div>
        <q-linear-progress
          :value="timer.progress.value"
          :color="progressColor"
          track-color="grey-3"
          :instant-feedback="timer.remaining.value === props.totpConfig.period"
          rounded
          class="timer-bar"
        />
      </div>

      <q-btn flat round dense icon="content_copy" @click="copyCode">
        <q-tooltip>Copy TOTP code</q-tooltip>
      </q-btn>

      <q-btn flat round dense icon="close" @click="handleClose">
        <q-tooltip>Hide TOTP</q-tooltip>
      </q-btn>
    </div>
  </div>
</template>

<style scoped lang="scss">
.totp-display {
  padding: 8px 0;
}

.totp-code {
  font-family: monospace;
  font-size: 1.5rem;
  font-weight: 600;
  letter-spacing: 0.2em;
}

.timer-bar {
  height: 4px;
  margin-top: 4px;
}
</style>
