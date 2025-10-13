import type { JWTPayload } from "jose";

export type DecodedToken = JWTPayload & {
  iat: number;
  exp: number;
  roles: string[];
  username: string;
  email: string;
  user_id: string;
};
