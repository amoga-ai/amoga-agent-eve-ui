import { NextResponse } from "next/server";
import {
  createPasswordSessionToken,
  hasSameOriginRequest,
  PASSWORD_SESSION_COOKIE_NAME,
  PASSWORD_SESSION_MAX_AGE,
  verifyUserLogin,
} from "@core/auth/password-auth";
import {
  AUTH_HINT_COOKIE_MAX_AGE,
  AUTH_HINT_COOKIE_NAME,
  AUTH_HINT_COOKIE_VALUE,
  isSecureAuthHintCookie,
} from "@core/auth/auth-hint";
import { getSetupStatus } from "@core/auth/setup";

export async function POST(request: Request) {
  const setupStatus = await getSetupStatus();

  if (setupStatus.authMode !== "password") {
    return NextResponse.json({ error: "Password sign-in is not configured." }, { status: 409 });
  }

  if (!hasSameOriginRequest(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }

  const body = (await request.json().catch(() => null)) as
    | { username?: unknown; password?: unknown }
    | null;
  const username = typeof body?.username === "string" ? body.username : "";
  const password = typeof body?.password === "string" ? body.password : "";

  const user = verifyUserLogin(username, password);
  if (!user) {
    return NextResponse.json({ error: "Incorrect username or password." }, { status: 401 });
  }

  const response = NextResponse.json({ ok: true });
  const secure = isSecureAuthHintCookie();

  response.cookies.set(PASSWORD_SESSION_COOKIE_NAME, createPasswordSessionToken(user.id), {
    httpOnly: true,
    maxAge: PASSWORD_SESSION_MAX_AGE,
    path: "/",
    sameSite: "lax",
    secure,
  });
  response.cookies.set(AUTH_HINT_COOKIE_NAME, AUTH_HINT_COOKIE_VALUE, {
    httpOnly: false,
    maxAge: AUTH_HINT_COOKIE_MAX_AGE,
    path: "/",
    sameSite: "lax",
    secure,
  });

  return response;
}
