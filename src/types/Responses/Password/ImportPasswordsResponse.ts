export type ImportPasswordRowResult = {
  row: number;
  success: boolean;
  error?: string;
};

export type ImportPasswordsResponse = {
  results: ImportPasswordRowResult[];
  successCount: number;
  failureCount: number;
};
