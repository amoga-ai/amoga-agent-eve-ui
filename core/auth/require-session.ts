import { cookies } from "next/headers";
import { getUserConfig } from "../../plugins/agents/registry/settings";
import {
  getChatPassword,
  PASSWORD_SESSION_COOKIE_NAME,
  readPasswordSessionUser,
} from "./password-auth";

// The logged-in user's id, or null. In local dev without a password, everyone is "local-dev".
export async function getChatUserId(): Promise<string | null> {
  if (!getChatPassword()) return process.env.NODE_ENV !== "production" ? "local-dev" : null;
  const store = await cookies();
  return readPasswordSessionUser(store.get(PASSWORD_SESSION_COOKIE_NAME)?.value);
}

export async function hasChatSession(): Promise<boolean> {
  return (await getChatUserId()) !== null;
}

export async function isAdminSession(): Promise<boolean> {
  const userId = await getChatUserId();
  if (userId === "local-dev") return true;
  return userId ? getUserConfig(userId)?.role === "admin" : false;
}