<script setup lang="ts">
import TimeBasedShareDetailsForm from "components/TimeBasedShare/TimeBasedShareDetailsForm.vue";
import { handleResourceNotfoundError } from "src/functions/handle-generic-axios-error";
import TimeBasedShareService from "src/services/TimeBasedShareService";
import type { TimeBasedShare } from "src/types/TimeBasedShare/TimeBasedShare";
import { onMounted, ref } from "vue";
import { useRouter } from "vue-router";

/* ============ PROPS ============ */

const props = defineProps<{
  shareId: string;
}>();

/* ========= LOCAL SCOPE ========= */

const $router = useRouter();

/* ============= REFS ============ */

const loading = ref(true);
const shareInfo = ref<TimeBasedShare | null>(null);

/* ============ HOOKS ============ */

onMounted(async () => {
  await loadShare();
});

/* =========== METHODS =========== */

async function loadShare() {
  loading.value = true;

  try {
    const res = await TimeBasedShareService.get(props.shareId);
    shareInfo.value = res.data;
  } catch (err) {
    handleResourceNotfoundError(err, $router);
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <q-page padding>
    <div class="time-based-share-page">
      <!-- Loading -->
      <div v-if="loading" class="flex flex-center q-pa-xl">
        <q-spinner size="xl" color="primary" />
      </div>

      <!-- Share info -->
      <template v-else-if="shareInfo">
        <div class="text-h2 q-mb-md">Shared Password</div>

        <my-q-card flat>
          <q-card-section>
            <TimeBasedShareDetailsForm :share-info="shareInfo" />
          </q-card-section>
        </my-q-card>
      </template>
    </div>
  </q-page>
</template>

<style scoped lang="scss">
.time-based-share-page {
  max-width: 700px;
  margin: 0 auto;
}
</style>
