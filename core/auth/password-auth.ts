import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { getUserConfig, type UserConfig } from "../../plugins/agents/registry/settings";

export const PASSWORD_SESSION_COOKIE_NAME = "eve_chat_session";
export const PASSWORD_SESSION_MAX_AGE = 60 * 60 * 24 * 30;

const TOKEN_VERSION = "v2";

// Secret that signs login sessions. Users log in with their own passwords from the settings JSON.
export function getChatPassword() {
  return process.env.EVE_CHAT_PASSWORD?.trim() ?? "";
}

// Checks a username and password against the users in the settings JSON.
export function verifyUserLogin(username: string, candidate: string): UserConfig | null {
  const user = getUserConfig(username.trim().toLowerCase());
  const expected = user ? (process.env[user.passwordEnv]?.trim() ?? "") : "";
  // Always compare, so the response time doesn't reveal which usernames exist.
  const matches = timingSafeEqual(hash(candidate), hash(expected));
  return user && expected && matches ? user : null;
}

export function createPasswordSessionToken(userId: string, now = Date.now()) {
  const expiresAt = Math.floor(now / 1000) + PASSWORD_SESSION_MAX_AGE;
  const payload = `${TOKEN_VERSION}.${Buffer.from(userId).toString("base64url")}.${expiresAt}`;
  return `${payload}.${sign(payload)}`;
}

// Returns the logged-in user id from a session cookie, or null if it's missing, expired or tampered with.
export function readPasswordSessionUser(token: string | undefined, now = Date.now()): string | null {
  if (!token || !getChatPassword()) return null;

  const [version, encodedUser, expiresAtRaw, signature, ...extra] = token.split(".");
  const expiresAt = Number(expiresAtRaw);

  if (
    version !== TOKEN_VERSION ||
    !encodedUser ||
    !signature ||
    extra.length > 0 ||
    !Number.isSafeInteger(expiresAt) ||
    expiresAt <= Math.floor(now / 1000)
  ) {
    return null;
  }

  const expected = sign(`${version}.${encodedUser}.${expiresAt}`);
  if (!timingSafeEqual(hash(signature), hash(expected))) return null;

  const userId = Buffer.from(encodedUser, "base64url").toString();
  // A user removed from the settings JSON is logged out.
  return getUserConfig(userId) ? userId : null;
}

export function verifyPasswordSessionToken(token: string | undefined, now = Date.now()) {
  return readPasswordSessionUser(token, now) !== null;
}

export function getPasswordSessionUserFromHeaders(headers: Headers): string | null {
  const cookieHeader = headers.get("cookie");
  if (!cookieHeader) return null;

  const token = cookieHeader
    .split(";")
    .map((cookie) => cookie.trim().split("="))
    .find(([name]) => name === PASSWORD_SESSION_COOKIE_NAME)?.[1];

  return readPasswordSessionUser(token ? decodeURIComponent(token) : undefined);
}

export function getPasswordSessionFromHeaders(headers: Headers) {
  return getPasswordSessionUserFromHeaders(headers) !== null;
}

export function hasSameOriginRequest(request: Request) {
  const origin = request.headers.get("origin");
  const publicHost = request.headers.get("x-forwarded-host") ?? request.headers.get("host");

  if (!origin || !publicHost) {
    return false;
  }

  try {
    const originUrl = new URL(origin);
    const forwardedProtocol = request.headers.get("x-forwarded-proto");

    return (
      originUrl.host === publicHost &&
      (!forwardedProtocol || originUrl.protocol === `${forwardedProtocol}:`)
    );
  } catch {
    return false;
  }
}

function hash(value: string) {
  return createHash("sha256").update(value).digest();
}

function sign(payload: string) {
  return createHmac("sha256", getChatPassword()).update(payload).digest("base64url");
}