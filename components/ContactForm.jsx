"use client";

import { useState } from "react";

export default function ContactForm() {
  const [form, setForm] = useState({ name: "", email: "", message: "" });
  const [status, setStatus] = useState({ state: "", message: "" });
  const [submitting, setSubmitting] = useState(false);

  function set(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setStatus({ state: "", message: "" });

    if (!form.name.trim()) {
      setStatus({ state: "err", message: "Please tell me who you are — name is required." });
      return;
    }
    if (!form.message.trim()) {
      setStatus({ state: "err", message: "Please write a message." });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("https://formsubmit.co/ajax/samaydas97@gmail.com", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          name: form.name,
          email: form.email || "(not provided)",
          message: form.message,
          _subject: `CV contact form: message from ${form.name}`,
        }),
      });
      if (!res.ok) throw new Error("Could not send. Please try again.");
      setStatus({ state: "ok", message: "Sent — thanks, I'll get back to you soon." });
      setForm({ name: "", email: "", message: "" });
    } catch (err) {
      setStatus({ state: "err", message: err.message || "Could not send. Please try again." });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="contact-form" onSubmit={handleSubmit}>
      <label>
        Name <span className="required">*</span>
        <input type="text" value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="Your name" required />
      </label>
      <label>
        Email <span style={{ opacity: 0.6 }}>(optional, so I can reply)</span>
        <input type="email" value={form.email} onChange={(e) => set("email", e.target.value)} placeholder="you@example.com" />
      </label>
      <label>
        Message <span className="required">*</span>
        <textarea rows={4} value={form.message} onChange={(e) => set("message", e.target.value)} placeholder="What's up?" required />
      </label>
      {status.message && <div className={`form-msg ${status.state === "ok" ? "ok" : "err"}`}>{status.message}</div>}
      <button type="submit" className="btn btn-primary" disabled={submitting} style={{ alignSelf: "flex-start" }}>
        {submitting ? "Sending…" : "Send message"}
      </button>
    </form>
  );
}
