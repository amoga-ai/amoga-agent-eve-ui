import { NextResponse } from "next/server";
import { isAdminSession } from "@core/auth/require-session";

export async function GET() {
  return NextResponse.json({ isAdmin: await isAdminSession() });
}