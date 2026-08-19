// app/api/cv/route.js
import { NextResponse } from "next/server";
import { readCvData, writeCvData } from "../../../lib/github";
import { verifySessionToken } from "../../../lib/auth";

const COOKIE_NAME = "cv_session";

// Public: anyone with the link can view the CV data.
export async function GET() {
  try {
    const { data } = await readCvData();
    return NextResponse.json(data);
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// Protected: only a browser holding a valid session cookie (issued after a
// correct PIN) can write. This is the real, server-side enforced version of
// the edit lock — unlike the old client-side PIN, this cannot be bypassed by
// reading the page source.
export async function PUT(request) {
  const token = request.cookies.get(COOKIE_NAME)?.value;
  if (!verifySessionToken(token)) {
    return NextResponse.json({ error: "Not authorised. Please unlock edit mode first." }, { status: 401 });
  }

  const newData = await request.json().catch(() => null);
  if (!newData) {
    return NextResponse.json({ error: "Invalid data payload" }, { status: 400 });
  }

  try {
    const { sha } = await readCvData();
    await writeCvData(newData, sha);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
