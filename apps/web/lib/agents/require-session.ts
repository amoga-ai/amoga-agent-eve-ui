import { cookies } from "next/headers";
import {
  getChatPassword,
  PASSWORD_SESSION_COOKIE_NAME,
  verifyPasswordSessionToken,
} from "@/lib/password-auth";

export async function hasChatSession(): Promise<boolean> {
  // No password set: allow only in local development, never in production.
  if (!getChatPassword()) return process.env.NODE_ENV !== "production";
  const store = await cookies();
  return verifyPasswordSessionToken(store.get(PASSWORD_SESSION_COOKIE_NAME)?.value);
}