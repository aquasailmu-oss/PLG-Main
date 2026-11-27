import "server-only";
import { createHash, randomBytes, randomInt } from "node:crypto";

/** Single-purpose payment-link token: 32 random bytes, URL safe. Only its hash is stored. */
export function newToken(): { token: string; hash: string } {
  const token = randomBytes(32).toString("base64url");
  return { token, hash: hashToken(token) };
}

export const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export const isTokenShaped = (token: string) => /^[A-Za-z0-9_-]{43}$/.test(token);

// No 0/O or 1/I/L, so a reference can be read out over the phone.
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

export function newReference(): string {
  let out = "";
  for (let i = 0; i < 8; i++) out += ALPHABET[randomInt(ALPHABET.length)];
  return `PLG-${out}`;
}
