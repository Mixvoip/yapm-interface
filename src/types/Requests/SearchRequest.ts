export type SearchRequest = {
  search: string;
  vaultId?: string;
  page?: number;
  limit?: number;
  writeableOnly?: boolean;
};
