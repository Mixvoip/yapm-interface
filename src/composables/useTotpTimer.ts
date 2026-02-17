import { getRemainingSeconds } from "src/utils/totp";
import { computed, onUnmounted, ref } from "vue";

export function useTotpTimer(period: () => number) {
  const remaining = ref(0);
  let intervalId: ReturnType<typeof setInterval> | null = null;

  const progress = computed(() => remaining.value / period());

  function start() {
    stop();
    remaining.value = getRemainingSeconds(period());
    intervalId = setInterval(() => {
      remaining.value = getRemainingSeconds(period());
    }, 1000);
  }

  function stop() {
    if (intervalId !== null) {
      clearInterval(intervalId);
      intervalId = null;
    }
  }

  onUnmounted(() => {
    stop();
  });

  return {
    remaining,
    progress,
    start,
    stop,
  };
}
