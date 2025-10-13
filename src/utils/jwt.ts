import { importSPKI, jwtVerify } from "jose";
import type { DecodedToken } from "src/types/Auth/DecodedToken";
import PUBLIC_KEY_PEM from "./jwt-public-key";

let cachedKey: CryptoKey | undefined;

export async function verifyJwt(token: string | null): Promise<DecodedToken> {
  if (token === null) {
    throw new Error("Token is null");
  }

  if (cachedKey === undefined) {
    cachedKey = await importSPKI(PUBLIC_KEY_PEM, "RS256");
  }

  const { payload } = await jwtVerify<DecodedToken>(token, cachedKey, {
    algorithms: ["RS256"],
  });

  return payload;
}
