<script setup lang="ts">
import { onMounted, ref } from "vue";

/* ============ PROPS ============ */
/* ============ EMITS ============ */
/* ========= LOCAL SCOPE ========= */
const model = defineModel<string | null>({ default: "" });

const protocolOptions = [
  { label: "https://", value: "https://" },
  { label: "http://", value: "http://" },
  { label: "ftp://", value: "ftp://" },
  { label: "ftps://", value: "ftps://" },
  { label: "sftp://", value: "sftp://" },
  { label: "ws://", value: "ws://" },
  { label: "wss://", value: "wss://" },
  { label: "mailto://", value: "mailto://" },
  { label: "tel://", value: "tel://" },
  { label: "file://", value: "file://" },
  { label: "data://", value: "data://" },
  { label: "irc://", value: "irc://" },
  { label: "ssh://", value: "ssh://" },
];

/* ============= REFS ============ */
const internalProtocol = ref("https://");
const internalUrl = ref("");

/* ============ HOOKS ============ */
onMounted(() => {
  parseUrl(model.value);
});

/* =========== METHODS =========== */
function parseUrl(fullUrl: string | null | undefined) {
  if (fullUrl === null || fullUrl === undefined || fullUrl === "") {
    internalProtocol.value = "https://";
    internalUrl.value = "";
    return;
  }

  const match = fullUrl.match(/^([a-zA-Z][a-zA-Z\d+\-.]*:\/\/)(.*)$/);
  if (match !== null && match[1] !== undefined && match[2] !== undefined) {
    internalProtocol.value = match[1];
    internalUrl.value = match[2];
  } else {
    internalProtocol.value = "https://";
    internalUrl.value = fullUrl;
  }
}

function updateModel() {
  if (internalUrl.value === "" || internalUrl.value === null) {
    model.value = "";
  } else {
    model.value = `${internalProtocol.value}${internalUrl.value}`;
  }
}

function handleProtocolChange(value: string | number | null) {
  if (typeof value === "string") {
    internalProtocol.value = value;
  } else {
    internalProtocol.value = "https://";
  }
  updateModel();
}

function handleUrlChange(value: string | number | null) {
  if (typeof value === "string") {
    // Check if the input contains a protocol
    const protocolMatch = value.match(/^([a-zA-Z][a-zA-Z\d+\-.]*:\/\/)(.*)$/);

    if (protocolMatch !== null && protocolMatch[1] !== undefined && protocolMatch[2] !== undefined) {
      // Full URL with protocol was entered - split it
      internalProtocol.value = protocolMatch[1];
      internalUrl.value = protocolMatch[2];
    } else {
      // Just the URL part was entered
      internalUrl.value = value;
    }
  } else {
    internalUrl.value = "";
  }
  updateModel();
}
</script>

<template>
  <div class="url-input-container">
    <q-select
      :model-value="internalProtocol"
      :options="protocolOptions"
      emit-value
      map-options
      v-bind="$attrs"
      label="Protocol"
      class="protocol-select"
      popup-content-class="select-list-popup"
      @update:model-value="handleProtocolChange"
    />

    <q-input
      :model-value="internalUrl"
      v-bind="$attrs"
      placeholder="example.com"
      label="Target"
      class="url-input"
      @update:model-value="handleUrlChange"
    />
  </div>
</template>

<style scoped lang="scss">
.url-input-container {
  display: flex;

  .protocol-select {
    min-width: 100px;
    max-width: 120px;
    flex-shrink: 0;

    :deep(.q-field__control) {
      border-top-right-radius: 0;
      border-bottom-right-radius: 0;
    }

    :deep(.q-field__control):after {
      border-top-right-radius: 0;
      border-bottom-right-radius: 0;
    }
  }

  .url-input {
    flex: 1;

    :deep(.q-field__control) {
      border-top-left-radius: 0;
      border-bottom-left-radius: 0;
      border-left: none;
    }

    :deep(.q-field__control):after {
      border-top-left-radius: 0;
      border-bottom-left-radius: 0;
      border-left: none;
    }
  }

  // Ensure both fields have same height and styling
  .protocol-select :deep(.q-field__control),
  .url-input :deep(.q-field__control) {
    min-height: 40px;
  }

  // Handle focus states to maintain connection
  .protocol-select :deep(.q-field--focused .q-field__control):after,
  .url-input :deep(.q-field--focused .q-field__control):after {
    border-color: var(--q-primary);
  }

  // Re-add border for focused state
  .protocol-select :deep(.q-field--focused .q-field__control):after {
    border-right: 1px solid var(--q-primary);
  }

  .url-input :deep(.q-field--focused .q-field__control):after {
    border-left: 1px solid var(--q-primary);
  }
}
</style>
