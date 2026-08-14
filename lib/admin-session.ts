import "server-only";

import { SignJWT, jwtVerify } from "jose";

export const ADMIN_COOKIE = "branded_fast_admin";
const encoder = new TextEncoder();

function secret() {
  const value = process.env.ADMIN_JWT_SECRET;
  if (!value || value.length < 32) {
    throw new Error("ADMIN_JWT_SECRET must be set to a value of at least 32 characters.");
  }
  return encoder.encode(value);
}

export async function createAdminSession() {
  return new SignJWT({ role: "admin" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("12h")
    .sign(secret());
}

export async function isValidAdminSession(token: string | undefined) {
  if (!token) return false;
  try {
    const { payload } = await jwtVerify(token, secret());
    return payload.role === "admin";
  } catch {
    return false;
  }
}
