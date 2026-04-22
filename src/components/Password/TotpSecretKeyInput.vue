<script setup lang="ts">
import { base32Rule } from "src/functions/validation-rules/base32-rule";
import type { TotpAlgorithm } from "src/types/Totp/TotpAlgorithm";
import type { TotpDigits } from "src/types/Totp/TotpDigits";
import type { TotpPeriod } from "src/types/Totp/TotpPeriod";
import { TOTP_ALGORITHM_OPTIONS, TOTP_DIGITS_OPTIONS, TOTP_PERIOD_OPTIONS } from "src/utils/totp";

/* ============ PROPS ============ */
const secretKey = defineModel<string>("secretKey", { required: true });
const algorithm = defineModel<TotpAlgorithm>("algorithm", { required: true });
const period = defineModel<TotpPeriod>("period", { required: true });
const digits = defineModel<TotpDigits>("digits", { required: true });

const props = withDefaults(
  defineProps<{
    disable?: boolean;
    hint?: string;
  }>(),
  {
    disable: false,
  }
);
</script>

<template>
  <q-input
    v-model="secretKey"
    label="TOTP Secret Key (Base32)"
    filled
    :disable="props.disable"
    :hint="props.hint"
    :rules="[base32Rule]"
    lazy-rules="ondemand"
    bottom-slots
  >
    <template v-if="$slots.prepend" #prepend>
      <slot name="prepend" />
    </template>
    <template #append>
      <q-icon
        name="settings"
        class="cursor-pointer"
        :class="{ 'text-grey-5': props.disable || secretKey.trim() === '' }"
      >
        <q-menu anchor="bottom right" self="top right" class="totp-settings-menu">
          <div class="q-pa-md">
            <div class="text-subtitle2 q-mb-sm">TOTP Settings</div>

            <q-select
              v-model="algorithm"
              :options="TOTP_ALGORITHM_OPTIONS"
              label="Algorithm"
              filled
              dense
              emit-value
              map-options
              class="q-mb-sm"
            />

            <q-select
              v-model="period"
              :options="TOTP_PERIOD_OPTIONS"
              label="Period"
              filled
              dense
              emit-value
              map-options
              class="q-mb-sm"
            />

            <q-select
              v-model="digits"
              :options="TOTP_DIGITS_OPTIONS"
              label="Digits"
              filled
              dense
              emit-value
              map-options
            />
          </div>
        </q-menu>
        <q-tooltip>TOTP Settings</q-tooltip>
      </q-icon>
    </template>
  </q-input>
</template>

<style scoped lang="scss"></style>
