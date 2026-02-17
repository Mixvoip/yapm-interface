import type { ClientEncryptedData } from "src/types/Encryption/ClientEncryptedData";
import type { RequestPasswordGroupPermission } from "src/types/Requests/Password/RequestPasswordGroupPermission";
import type { TotpDataDto } from "src/types/Requests/Password/TotpDataDto";
import type { UserPermissionDto } from "src/types/Requests/User/UserPermissionDto";

export type CreatePasswordRequest = {
  title: string;
  encryptedPassword: ClientEncryptedData;
  encryptedUsername?: ClientEncryptedData | null;
  target?: string | null;
  description?: string | null;
  location?: string | null;
  externalId?: string | null;
  vaultId: string;
  folderId?: string;
  groups: RequestPasswordGroupPermission[];
  userPermissions?: UserPermissionDto[];
  totp?: TotpDataDto;
};
