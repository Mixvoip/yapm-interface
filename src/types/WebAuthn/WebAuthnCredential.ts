export type WebAuthnCredential = {
  id: string;
  name: string;
  cacheOnUse: boolean;
  lastUsedAt: string | null;
  createdAt: string;
  createdBy: string;
  updatedAt: string;
  updatedBy: string | null;
};
