import type { AuditAction } from "src/enums/AuditAction";

export type ChangelogSummarized = {
  id: string;
  type: AuditAction;
  userEmail: string | null;
  fields: string[] | null;
  timeStamp: string;
};
