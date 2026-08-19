// app/api/auth/route.js
import { NextResponse } from "next/server";
import { checkPin, createSessionToken } from "../../../lib/auth";

const COOKIE_NAME = "cv_session";

export async function POST(request) {
  const body = await request.json().catch(() => ({}));
  const pin = String(body.pin || "");

  if (!checkPin(pin)) {
    return NextResponse.json({ ok: false, error: "Incorrect PIN" }, { status: 401 });
  }

  const token = createSessionToken();
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    maxAge: 60 * 60 * 12, // 12 hours
    path: "/",
  });
  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(COOKIE_NAME);
  return res;
}
