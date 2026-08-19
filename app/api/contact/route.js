// app/api/contact/route.js
// Validates the message server-side (name is mandatory), then forwards it by
// email via FormSubmit's AJAX endpoint — a free, zero-signup email relay.
// No SMTP credentials or API keys need to be managed for this to work.

import { NextResponse } from "next/server";

const OWNER_EMAIL = process.env.CONTACT_EMAIL || "samaydas97@gmail.com";

export async function POST(request) {
  const body = await request.json().catch(() => ({}));
  const name = String(body.name || "").trim();
  const email = String(body.email || "").trim();
  const message = String(body.message || "").trim();

  if (!name) {
    return NextResponse.json({ error: "Name is required." }, { status: 400 });
  }
  if (!message) {
    return NextResponse.json({ error: "Message is required." }, { status: 400 });
  }
  if (name.length > 200 || message.length > 5000) {
    return NextResponse.json({ error: "That submission is too long." }, { status: 400 });
  }

  try {
    const res = await fetch(`https://formsubmit.co/ajax/${OWNER_EMAIL}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        name,
        email: email || "(not provided)",
        message,
        _subject: `CV contact form: message from ${name}`,
      }),
    });

    if (!res.ok) {
      throw new Error("Email relay declined the message.");
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: "Could not send your message right now. Please try again later." }, { status: 502 });
  }
}
