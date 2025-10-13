import type { ShareProcessMinimised } from "src/types/ShareProcess/ShareProcessMinimised";

export type ShareProcess = ShareProcessMinimised & {
  totalItems: number;
  processedItems: number;
  failedItems: number;
  message: string;
  createdAt: string;
  createdBy: string;
  updatedAt: string;
  startedAt: string;
  finishedAt: string;
};
