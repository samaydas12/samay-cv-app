// lib/auth.js
// Lightweight server-side session: PIN is compared on the server (never sent
// to the client in any hashed/reversible form), and a signed cookie proves
// the browser was verified without needing a full auth library or database.

import crypto from "crypto";

const SESSION_SECRET = process.env.SESSION_SECRET || "dev-only-insecure-secret";
const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours

function sign(payload) {
  const hmac = crypto.createHmac("sha256", SESSION_SECRET);
  hmac.update(payload);
  return hmac.digest("hex");
}

export function createSessionToken() {
  const expiresAt = Date.now() + SESSION_TTL_MS;
  const payload = `${expiresAt}`;
  const signature = sign(payload);
  return `${payload}.${signature}`;
}

export function verifySessionToken(token) {
  if (!token || typeof token !== "string" || !token.includes(".")) return false;
  const [payload, signature] = token.split(".");
  if (sign(payload) !== signature) return false;
  const expiresAt = Number(payload);
  if (Number.isNaN(expiresAt) || Date.now() > expiresAt) return false;
  return true;
}

export function checkPin(candidate) {
  const correct = process.env.EDIT_PIN || "";
  if (!correct) return false;
  // Constant-time-ish comparison to avoid trivial timing side-channels.
  if (candidate.length !== correct.length) return false;
  let diff = 0;
  for (let i = 0; i < correct.length; i++) {
    diff |= candidate.charCodeAt(i) ^ correct.charCodeAt(i);
  }
  return diff === 0;
}
