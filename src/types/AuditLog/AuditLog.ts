import type { AuditAction } from "src/enums/AuditAction";
import type { JSONValue } from "src/types/JSONValue";

export type AuditLog = {
  id: string;
  actionType: AuditAction;
  entityType: string;
  entityId: string | null;
  userId: string | null;
  userEmail: string | null;
  ipAddress: string | null;
  userAgent: string | null;
  oldValues: { [key: string]: JSONValue } | null;
  newValues: { [key: string]: JSONValue } | null;
  metadata: string | null;
  createdAt: string;
};
