<script setup lang="ts">
import AutoSelect from "components/AutoSelect.vue";
import type { AuditLog } from "src/types/AuditLog/AuditLog";
import type { Changelog } from "src/types/Changelog/Changelog";
import type { JSONValue } from "src/types/JSONValue";

/* ============ PROPS ============ */
const modelValue = defineModel<boolean>({ required: true });
const { auditLog } = defineProps<{ auditLog: AuditLog | Changelog | null }>();

/* ============ EMITS ============ */

/* ========= LOCAL SCOPE ========= */

/* ============= REFS ============ */

/* ============ HOOKS ============ */

/* =========== METHODS =========== */
function formatJsonValue(value: { [key: string]: JSONValue } | null): string {
  if (value === null) {
    return "—";
  }

  return JSON.stringify(value, null, 2);
}

function isAuditLog(item: AuditLog | Changelog): item is AuditLog {
  return "entityId" in item;
}
</script>

<template>
  <q-dialog v-if="auditLog !== null" v-model="modelValue">
    <my-q-card>
      <q-card-section>
        <h6>Audit log details</h6>
      </q-card-section>

      <q-card-section>
        <div class="text-h6 q-mb-sm">Basic information</div>
        <q-list dense>
          <q-item>
            <q-item-section side class="label-section">
              <q-item-label>Action type:</q-item-label>
            </q-item-section>
            <q-item-section>{{ auditLog.actionType }}</q-item-section>
          </q-item>

          <template v-if="isAuditLog(auditLog)">
            <q-item>
              <q-item-section side class="label-section">
                <q-item-label>Entity type:</q-item-label>
              </q-item-section>
              <q-item-section>{{ auditLog.entityType }}</q-item-section>
            </q-item>

            <q-item>
              <q-item-section side class="label-section">
                <q-item-label>Entity id:</q-item-label>
              </q-item-section>
              <q-item-section>
                <AutoSelect>{{ auditLog.entityId || "—" }}</AutoSelect>
              </q-item-section>
            </q-item>

            <q-item>
              <q-item-section side class="label-section">
                <q-item-label>User id:</q-item-label>
              </q-item-section>
              <q-item-section>
                <AutoSelect>{{ auditLog.userId || "—" }}</AutoSelect>
              </q-item-section>
            </q-item>
          </template>

          <q-item>
            <q-item-section side class="label-section">
              <q-item-label>User email:</q-item-label>
            </q-item-section>
            <q-item-section>{{ auditLog.userEmail || "—" }}</q-item-section>
          </q-item>

          <q-item v-if="isAuditLog(auditLog)">
            <q-item-section side class="label-section">
              <q-item-label>IP address:</q-item-label>
            </q-item-section>
            <q-item-section>
              <AutoSelect>{{ auditLog.ipAddress || "—" }}</AutoSelect>
            </q-item-section>
          </q-item>

          <q-item v-if="isAuditLog(auditLog)">
            <q-item-section side class="label-section">
              <q-item-label>User agent:</q-item-label>
            </q-item-section>
            <q-item-section class="user-agent">{{ auditLog.userAgent || "—" }}</q-item-section>
          </q-item>

          <q-item>
            <q-item-section side class="label-section">
              <q-item-label>Created at:</q-item-label>
            </q-item-section>
            <q-item-section>
              <AutoSelect>{{ auditLog.createdAt }}</AutoSelect>
            </q-item-section>
          </q-item>

          <template v-if="isAuditLog(auditLog)">
            <q-item v-if="auditLog.metadata">
              <q-item-section side class="label-section">
                <q-item-label>Metadata:</q-item-label>
              </q-item-section>
              <q-item-section>{{ auditLog.metadata }}</q-item-section>
            </q-item>
          </template>
        </q-list>
      </q-card-section>

      <!-- Old Values -->
      <q-card-section v-if="auditLog.oldValues">
        <div class="text-h6 q-mb-sm">Old values</div>
        <div class="json-container json-container-old">
          <pre class="json-pre">{{ formatJsonValue(auditLog.oldValues) }}</pre>
        </div>
      </q-card-section>

      <!-- New Values -->
      <q-card-section v-if="auditLog.newValues">
        <div class="text-h6 q-mb-sm">New values</div>
        <div class="json-container json-container-new">
          <pre class="json-pre">{{ formatJsonValue(auditLog.newValues) }}</pre>
        </div>
      </q-card-section>

      <q-card-actions class="q-pa-none q-mt-md" align="right">
        <my-q-btn flat label="Close" v-close-popup />
      </q-card-actions>
    </my-q-card>
  </q-dialog>
</template>

<style scoped lang="scss">
.q-card {
  width: 600px;
  max-width: 90vw;
}

.label-section {
  min-width: 120px;
  max-width: 120px;

  .q-item__label {
    font-weight: 600;
  }
}

.user-agent {
  font-size: 0.85em;
  word-break: break-all;
}

.json-container {
  background: rgba(0, 0, 0, 0.05);
  border-radius: 4px;
  border: 1px solid var(--q-separator-color);
  padding: 12px;

  .body--dark & {
    background: rgba(255, 255, 255, 0.05);
  }
}

.json-container-old {
  background: rgba(244, 67, 54, 0.1);
  border-color: rgba(244, 67, 54, 0.3);

  .body--dark & {
    background: rgba(244, 67, 54, 0.12);
    border-color: rgba(244, 67, 54, 0.4);
  }
}

.json-container-new {
  background: rgba(76, 175, 80, 0.1);
  border-color: rgba(76, 175, 80, 0.3);

  .body--dark & {
    background: rgba(76, 175, 80, 0.12);
    border-color: rgba(76, 175, 80, 0.4);
  }
}

.json-pre {
  font-family: "Courier New", monospace;
  font-size: 12px;
  line-height: 1.4;
  margin: 0;
  white-space: pre-wrap;
  word-wrap: break-word;
}
</style>
