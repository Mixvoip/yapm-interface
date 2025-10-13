<script setup lang="ts">
import { MaterialIcons } from "components/material-icons";
import type { ValidationRule } from "quasar";
import { requiredRule } from "src/functions/validation-rules/required-rule";

/* ============ PROPS ============ */

const modelValue = defineModel({ default: "" });

/* ============ EMITS ============ */

/* ========= LOCAL SCOPE ========= */

/* ============= REFS ============ */

/* ============ HOOKS ============ */

/* =========== METHODS =========== */

function isValidIcon(iconName: string) {
  return MaterialIcons.includes(iconName);
}

const validateIcon: ValidationRule<string | null> = (value) => {
  if (value === null || value === "" || isValidIcon(value)) {
    return true;
  }

  return "Invalid icon name";
};
</script>

<template>
  <q-input
    v-model="modelValue"
    label="Material icon name"
    filled
    type="text"
    lazy-rules="ondemand"
    bottom-slots
    :rules="[validateIcon, requiredRule]"
  >
    <template #append>
      <q-icon v-if="isValidIcon(modelValue)" :name="modelValue" size="24px" />
    </template>

    <template #hint>
      <a href="https://fonts.google.com/icons?icon.set=Material+Icons" target="_blank" @click.stop>
        Browse Material Icons
        <q-icon name="open_in_new" size="12px" />
      </a>
      to find icon names
    </template>
  </q-input>
</template>

<style scoped lang="scss"></style>
