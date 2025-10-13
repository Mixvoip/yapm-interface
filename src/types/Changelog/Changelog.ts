import type { AuditAction } from "src/enums/AuditAction";
import type { JSONValue } from "src/types/JSONValue";

export type Changelog = {
  id: string;
  actionType: AuditAction;
  userEmail: string | null;
  oldValues: { [key: string]: JSONValue } | null;
  newValues: { [key: string]: JSONValue } | null;
  createdAt: string;
};
