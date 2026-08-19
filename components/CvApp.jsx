"use client";

import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import ParticleBackground from "./ParticleBackground";
import Typewriter from "./Typewriter";
import Reveal from "./Reveal";
import ContactForm from "./ContactForm";
import SectionNav from "./SectionNav";
import StatCounter from "./StatCounter";

function TextField({ value, onChange, placeholder, area, rows }) {
  if (area) {
    return (
      <textarea rows={rows || 2} defaultValue={value || ""} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
    );
  }
  return <input type="text" defaultValue={value || ""} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />;
}

function RemoveBtn({ onClick }) {
  return (
    <button type="button" className="rm-btn" title="Remove" onClick={onClick}>
      ×
    </button>
  );
}

function SectionHead({ tag, title, editMode, onAdd, addLabel }) {
  return (
    <div className="section-head">
      <div className="section-head-left">
        <span className="section-tag">{tag}</span>
        <h2>{title}</h2>
      </div>
      {editMode && onAdd && (
        <button type="button" className="add-btn" onClick={onAdd}>
          {addLabel}
        </button>
      )}
    </div>
  );
}

export default function CvApp() {
  const [data, setData] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [editMode, setEditMode] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [showPinModal, setShowPinModal] = useState(false);
  const [pinValue, setPinValue] = useState("");
  const [pinError, setPinError] = useState("");
  const [saveState, setSaveState] = useState("");
  const [theme, setTheme] = useState("dark");
  const [isOwner, setIsOwner] = useState(false);
  const [installPrompt, setInstallPrompt] = useState(null);
  const saveTimer = useRef(null);

  useEffect(() => {
    function handleBeforeInstall(e) {
      e.preventDefault();
      setInstallPrompt(e);
    }
    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    return () => window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
  }, []);

  async function handleInstall() {
    if (!installPrompt) return;
    installPrompt.prompt();
    await installPrompt.userChoice;
    setInstallPrompt(null);
  }

  // Theme: persisted in localStorage, applied to <html data-theme="...">
  useEffect(() => {
    const saved = localStorage.getItem("cv-theme");
    const initial = saved || "dark";
    setTheme(initial);
    document.documentElement.setAttribute("data-theme", initial);
  }, []);

  function toggleTheme() {
    setTheme((prev) => {
      const next = prev === "dark" ? "light" : "dark";
      localStorage.setItem("cv-theme", next);
      document.documentElement.setAttribute("data-theme", next);
      return next;
    });
  }

  // Owner-only edit affordance: the Edit button is completely invisible to
  // regular visitors. It only appears when the page is opened with a secret
  // query param, e.g. https://your-site/?edit=samay — bookmark that URL.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("edit") === "samay") {
      setIsOwner(true);
    }
  }, []);

  useEffect(() => {
    fetch("/api/cv")
      .then((res) => {
        if (!res.ok) throw new Error("Could not load CV data (" + res.status + ")");
        return res.json();
      })
      .then((json) => setData(json))
      .catch((err) => setLoadError(err.message));
  }, []);

  const scheduleSave = useCallback((nextData) => {
    clearTimeout(saveTimer.current);
    setSaveState("saving");
    saveTimer.current = setTimeout(async () => {
      try {
        const res = await fetch("/api/cv", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(nextData),
        });
        if (!res.ok) throw new Error();
        setSaveState("saved");
        setTimeout(() => setSaveState(""), 1500);
      } catch {
        setSaveState("error");
      }
    }, 500);
  }, []);

  function update(mutator) {
    setData((prev) => {
      const next = JSON.parse(JSON.stringify(prev));
      mutator(next);
      scheduleSave(next);
      return next;
    });
  }

  async function handleEditClick() {
    if (editMode) {
      setEditMode(false);
      return;
    }
    if (unlocked) {
      setEditMode(true);
      return;
    }
    setShowPinModal(true);
    setPinError("");
  }

  async function submitPin() {
    const res = await fetch("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pin: pinValue }),
    });
    if (res.ok) {
      setUnlocked(true);
      setEditMode(true);
      setShowPinModal(false);
      setPinValue("");
      setPinError("");
    } else {
      setPinError("Incorrect PIN.");
    }
  }

  function handlePrint() {
    window.print();
  }

  const phrases = useMemo(() => {
    if (!data) return [];
    return data.profile.role
      .split(/—|·/)
      .map((s) => s.trim())
      .filter(Boolean);
  }, [data]);

  const allDiffs = useMemo(() => {
    if (!data) return [];
    const seen = new Set();
    const result = [];
    data.experience.forEach((e) => {
      (e.diffs || []).forEach((d) => {
        if (!seen.has(d)) {
          seen.add(d);
          result.push(d);
        }
      });
    });
    return result;
  }, [data]);

  if (loadError) {
    return <div className="state-banner error">Could not load the CV: {loadError}.</div>;
  }
  if (!data) {
    return (
      <>
        <ParticleBackground theme={theme} />
        <div className="state-banner">Booting up…</div>
      </>
    );
  }

  const p = data.profile;

  return (
    <>
      <ParticleBackground theme={theme} />

      <div className="topbar">
        <div className="topbar-inner">
          <span className="topbar-name">samay-das.dev</span>
          <SectionNav />
          <div className="topbar-actions">
            {installPrompt && (
              <button className="btn btn-primary" onClick={handleInstall}>
                ⬇ Install App
              </button>
            )}
            {isOwner && (
              <span className={`save-indicator ${saveState ? "show" : ""} ${saveState === "error" ? "error" : ""}`}>
                {saveState === "saving" ? "saving…" : saveState === "saved" ? "saved ✓" : saveState === "error" ? "save failed" : ""}
              </span>
            )}
            <button className="btn" onClick={toggleTheme} title="Toggle theme">
              {theme === "dark" ? "☀ Light" : "● Dark"}
            </button>
            <button className="btn btn-primary" onClick={handlePrint}>
              📄 One-Page CV
            </button>
            {isOwner && (
              <button className={`btn ${editMode ? "active" : ""}`} onClick={handleEditClick}>
                {editMode ? "✓ Done" : "✎ Edit"}
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="wrap">
        <header className="hero" id="hero">
          {editMode ? (
            <>
              <div className="pkg-line edit">
                <span className="status-dot" />
                <TextField value={p.status} onChange={(v) => update((d) => (d.profile.status = v))} placeholder="status line" />
                <TextField value={p.location} onChange={(v) => update((d) => (d.profile.location = v))} placeholder="location" />
              </div>
              <div className="edit" style={{ marginBottom: 8 }}>
                <TextField value={p.name} onChange={(v) => update((d) => (d.profile.name = v))} placeholder="Full name" />
              </div>
              <div className="edit" style={{ marginBottom: 14 }}>
                <TextField value={p.role} onChange={(v) => update((d) => (d.profile.role = v))} placeholder="Role — split by · for typewriter phrases" />
              </div>
              <div className="edit" style={{ marginBottom: 18 }}>
                <TextField area rows={3} value={p.summary} onChange={(v) => update((d) => (d.profile.summary = v))} />
              </div>
              <div className="contact-row edit">
                <TextField value={p.email} onChange={(v) => update((d) => (d.profile.email = v))} placeholder="email" />
                <TextField value={p.phone} onChange={(v) => update((d) => (d.profile.phone = v))} placeholder="phone" />
                <TextField value={p.github} onChange={(v) => update((d) => (d.profile.github = v))} placeholder="github url" />
                <TextField value={p.linkedin} onChange={(v) => update((d) => (d.profile.linkedin = v))} placeholder="linkedin url" />
              </div>
            </>
          ) : (
            <>
              <div className="pkg-line">
                <span className="status-dot" />
                {p.status} · {p.location}
              </div>
              <h1>{p.name}</h1>
              <Typewriter phrases={phrases.length ? phrases : [p.role]} />
              <p className="summary">{p.summary}</p>
              <div className="contact-row">
                {p.email && <a href={`mailto:${p.email}`}>✉ {p.email}</a>}
                {p.phone && <a href={`tel:${p.phone.replace(/\s/g, "")}`}>☎ {p.phone}</a>}
                {p.github && (
                  <a href={p.github} target="_blank" rel="noopener noreferrer">
                    ⌥ {p.github.replace(/^https?:\/\//, "")}
                  </a>
                )}
                {p.linkedin && (
                  <a href={p.linkedin} target="_blank" rel="noopener noreferrer">
                    in LinkedIn
                  </a>
                )}
              </div>
            </>
          )}
          <div className="scroll-hint">
            <span className="line" /> scroll
          </div>
        </header>

        <Reveal as="section" id="stack">
          <SectionHead
            tag="01"
            title="Stack"
            editMode={editMode}
            addLabel="+ group"
            onAdd={() => update((d) => d.skills.push({ label: "new group", items: [] }))}
          />
          {data.skills.map((group, gi) => (
            <div className="dep-group" key={gi}>
              <div className="dep-group-head">
                {editMode ? (
                  <>
                    <TextField value={group.label} onChange={(v) => update((d) => (d.skills[gi].label = v))} placeholder="group name" />
                    <RemoveBtn onClick={() => update((d) => d.skills.splice(gi, 1))} />
                  </>
                ) : (
                  <span className="dep-group-label">{group.label}</span>
                )}
              </div>
              <div className="chip-row">
                {group.items.map((item, ii) =>
                  editMode ? (
                    <span className="chip" key={ii}>
                      <TextField value={item} onChange={(v) => update((d) => (d.skills[gi].items[ii] = v))} placeholder="skill" />
                      <RemoveBtn onClick={() => update((d) => d.skills[gi].items.splice(ii, 1))} />
                    </span>
                  ) : (
                    <span className="chip" key={ii}>
                      {item}
                    </span>
                  )
                )}
                {editMode && (
                  <button type="button" className="chip chip-add" onClick={() => update((d) => d.skills[gi].items.push("new skill"))}>
                    + add
                  </button>
                )}
              </div>
            </div>
          ))}
        </Reveal>

        <Reveal as="section" id="experience">
          <SectionHead
            tag="02"
            title="Experience"
            editMode={editMode}
            addLabel="+ entry"
            onAdd={() =>
              update((d) =>
                d.experience.unshift({ version: "v0.0.0", role: "New role", org: "Organisation", dates: "", bullets: [], diffs: [] })
              )
            }
          />
          {data.experience.map((entry, ei) => (
            <div className="entry" key={ei}>
              {editMode && (
                <div className="entry-remove">
                  <RemoveBtn onClick={() => update((d) => d.experience.splice(ei, 1))} />
                </div>
              )}
              {editMode ? (
                <>
                  <div className="meta-grid edit">
                    <TextField value={entry.version} onChange={(v) => update((d) => (d.experience[ei].version = v))} placeholder="version" />
                    <TextField value={entry.dates} onChange={(v) => update((d) => (d.experience[ei].dates = v))} placeholder="dates" />
                  </div>
                  <div className="edit" style={{ marginBottom: 6 }}>
                    <TextField value={entry.role} onChange={(v) => update((d) => (d.experience[ei].role = v))} placeholder="Role title" />
                  </div>
                  <div className="edit" style={{ marginBottom: 12 }}>
                    <TextField value={entry.org} onChange={(v) => update((d) => (d.experience[ei].org = v))} placeholder="Organisation" />
                  </div>
                  <div className="edit">
                    {entry.bullets.map((b, bi) => (
                      <div className="field-row" key={bi}>
                        <TextField area rows={1} value={b} onChange={(v) => update((d) => (d.experience[ei].bullets[bi] = v))} />
                        <RemoveBtn onClick={() => update((d) => d.experience[ei].bullets.splice(bi, 1))} />
                      </div>
                    ))}
                    <button type="button" className="add-btn" style={{ marginBottom: 10 }} onClick={() => update((d) => d.experience[ei].bullets.push("New achievement"))}>
                      + bullet
                    </button>
                  </div>
                  <div className="diff-row edit">
                    {entry.diffs.map((dd, di) => (
                      <span className="chip" key={di}>
                        <TextField value={dd} onChange={(v) => update((d) => (d.experience[ei].diffs[di] = v))} placeholder="▲ 20% metric" />
                        <RemoveBtn onClick={() => update((d) => d.experience[ei].diffs.splice(di, 1))} />
                      </span>
                    ))}
                    <button type="button" className="add-btn" onClick={() => update((d) => d.experience[ei].diffs.push("▲ 0% metric"))}>
                      + stat
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div className="entry-top">
                    <span className="version">{entry.version}</span>
                    <span className="entry-dates">{entry.dates}</span>
                  </div>
                  <h3 className="entry-role">{entry.role}</h3>
                  <div className="entry-org">{entry.org}</div>
                  <ul>
                    {entry.bullets.map((b, bi) => (
                      <li key={bi}>{b}</li>
                    ))}
                  </ul>
                  {entry.diffs.length > 0 && (
                    <div className="diff-row">
                      {entry.diffs.map((dd, di) => (
                        <span className="diff" key={di}>
                          {dd}
                        </span>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          ))}
        </Reveal>

        <Reveal as="section" id="projects">
          <SectionHead
            tag="03"
            title="Projects"
            editMode={editMode}
            addLabel="+ project"
            onAdd={() => update((d) => d.projects.push({ name: "New project", description: "", live: false, links: [] }))}
          />
          {data.projects.map((proj, pi) => (
            <div className="project" key={pi}>
              {editMode && (
                <div className="entry-remove">
                  <RemoveBtn onClick={() => update((d) => d.projects.splice(pi, 1))} />
                </div>
              )}
              {editMode ? (
                <>
                  <div className="edit" style={{ marginBottom: 6 }}>
                    <TextField value={proj.name} onChange={(v) => update((d) => (d.projects[pi].name = v))} placeholder="Project name" />
                  </div>
                  <div className="edit" style={{ marginBottom: 8 }}>
                    <TextField area rows={2} value={proj.description} onChange={(v) => update((d) => (d.projects[pi].description = v))} />
                  </div>
                  <label className="dep-group-label" style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 10 }}>
                    <input type="checkbox" defaultChecked={proj.live} onChange={(e) => update((d) => (d.projects[pi].live = e.target.checked))} />
                    mark as live
                  </label>
                  <div className="edit">
                    {proj.links.map((link, li) => (
                      <div className="field-row" key={li}>
                        <TextField value={link.label} onChange={(v) => update((d) => (d.projects[pi].links[li].label = v))} placeholder="label" />
                        <TextField value={link.url} onChange={(v) => update((d) => (d.projects[pi].links[li].url = v))} placeholder="https://..." />
                        <RemoveBtn onClick={() => update((d) => d.projects[pi].links.splice(li, 1))} />
                      </div>
                    ))}
                    <button type="button" className="add-btn" onClick={() => update((d) => d.projects[pi].links.push({ label: "link →", url: "https://" }))}>
                      + link
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10, flexWrap: "wrap" }}>
                    <h3>{proj.name}</h3>
                    {proj.live && (
                      <span className="badge-live">
                        <span className="status-dot" />
                        live
                      </span>
                    )}
                  </div>
                  {proj.description && <p>{proj.description}</p>}
                  {proj.links.length > 0 && (
                    <div className="project-links">
                      {proj.links.map((l, li) => (
                        <a href={l.url} target="_blank" rel="noopener noreferrer" key={li}>
                          {l.label}
                        </a>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          ))}
        </Reveal>

        <Reveal as="section" id="credentials">
          <SectionHead
            tag="04"
            title="Credentials"
            editMode={editMode}
            addLabel="+ credential"
            onAdd={() => update((d) => d.education.push({ kind: "Education", title: "New credential", detail: "" }))}
          />
          <div className="cred-grid">
            {data.education.map((c, ci) => (
              <div className="cred" key={ci}>
                {editMode && (
                  <div className="entry-remove">
                    <RemoveBtn onClick={() => update((d) => d.education.splice(ci, 1))} />
                  </div>
                )}
                {editMode ? (
                  <>
                    <div className="edit" style={{ marginBottom: 6 }}>
                      <TextField value={c.kind} onChange={(v) => update((d) => (d.education[ci].kind = v))} placeholder="Kind" />
                    </div>
                    <div className="edit" style={{ marginBottom: 6 }}>
                      <TextField value={c.title} onChange={(v) => update((d) => (d.education[ci].title = v))} placeholder="Title" />
                    </div>
                    <div className="edit">
                      <TextField value={c.detail} onChange={(v) => update((d) => (d.education[ci].detail = v))} placeholder="Institution / score / dates" />
                    </div>
                  </>
                ) : (
                  <>
                    <span className="cred-kind">{c.kind}</span>
                    <h3>{c.title}</h3>
                    <p>{c.detail}</p>
                  </>
                )}
              </div>
            ))}
          </div>
        </Reveal>

        <Reveal as="section" id="achievements">
          <SectionHead
            tag="05"
            title="Achievements"
            editMode={editMode}
            addLabel="+ award"
            onAdd={() => update((d) => (d.achievements = [...(d.achievements || []), { icon: "🏅", title: "New achievement", detail: "" }]))}
          />

          <div className="achievement-grid">
            {(data.achievements || []).map((a, ai) => (
              <div className="achievement-card" key={ai}>
                {editMode ? (
                  <>
                    <div className="entry-remove">
                      <RemoveBtn onClick={() => update((d) => d.achievements.splice(ai, 1))} />
                    </div>
                    <span className="achievement-icon">
                      <TextField value={a.icon} onChange={(v) => update((d) => (d.achievements[ai].icon = v))} placeholder="🏆" />
                    </span>
                    <div style={{ flex: 1 }}>
                      <div className="edit" style={{ marginBottom: 6 }}>
                        <TextField value={a.title} onChange={(v) => update((d) => (d.achievements[ai].title = v))} placeholder="Title" />
                      </div>
                      <div className="edit">
                        <TextField area rows={2} value={a.detail} onChange={(v) => update((d) => (d.achievements[ai].detail = v))} placeholder="Detail" />
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    <span className="achievement-icon">{a.icon}</span>
                    <div>
                      <h4>{a.title}</h4>
                      <p>{a.detail}</p>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>

          {allDiffs.length > 0 && (
            <>
              <div className="stat-grid-label">By the numbers</div>
              <div className="stat-grid">
                {allDiffs.map((d, di) => (
                  <StatCounter key={di} text={d} />
                ))}
              </div>
            </>
          )}
        </Reveal>

        <Reveal as="section" id="contact">
          <SectionHead tag="06" title="Get in touch" editMode={false} />
          <div className="contact-grid">
            <div className="contact-blurb">
              <h3>Say hello</h3>
              <p>
                Open to interesting conversations — roles, collaborations, or just a good technical
                discussion. Drop a message and I'll reply by email.
              </p>
              <div className="contact-row">
                {p.email && <a href={`mailto:${p.email}`}>✉ {p.email}</a>}
                {p.github && (
                  <a href={p.github} target="_blank" rel="noopener noreferrer">
                    ⌥ GitHub
                  </a>
                )}
              </div>
            </div>
            <ContactForm />
          </div>
        </Reveal>
      </div>

      <footer>living, breathing CV · particles react to your cursor · say hi above ↑</footer>

      <div className="print-sheet">
        <div className="ps-header">
          <div className="ps-header-left">
            <div className="ps-name">{p.name}</div>
            <div className="ps-role">{p.role}</div>
          </div>
          <div className="ps-header-right">
            {p.email && <div>{p.email}</div>}
            {p.phone && <div>{p.phone}</div>}
            {p.github && <div>{p.github.replace(/^https?:\/\//, "")}</div>}
            {p.location && <div>{p.location}</div>}
          </div>
        </div>

        <div className="ps-summary">{p.summary}</div>

        <div className="ps-h2">Experience</div>
        {data.experience.map((entry, ei) => (
          <div className="ps-entry" key={ei}>
            <div className="ps-entry-top">
              <span>{entry.role} — {entry.org}</span>
              <span>{entry.dates}</span>
            </div>
            <ul>
              {entry.bullets.slice(0, 4).map((b, bi) => (
                <li key={bi}>{b}</li>
              ))}
            </ul>
          </div>
        ))}

        <div className="ps-h2">Skills</div>
        <div className="ps-skills">
          {data.skills.map((g, gi) => (
            <div className="ps-skill-group" key={gi}>
              <b>{g.label}</b>
              <span>{g.items.join(", ")}</span>
            </div>
          ))}
        </div>

        <div className="ps-h2">Education &amp; Certifications</div>
        <div className="ps-cred-grid">
          {data.education.map((c, ci) => (
            <div className="ps-cred" key={ci}>
              <div className="ps-cred-kind">{c.kind}</div>
              <b>{c.title}</b>
              <div className="ps-cred-detail">{c.detail}</div>
            </div>
          ))}
        </div>
      </div>

      {showPinModal && (
        <div className="pin-modal-backdrop" onClick={() => setShowPinModal(false)}>
          <div className="pin-modal" onClick={(e) => e.stopPropagation()}>
            <h3>Enter PIN to edit</h3>
            <input
              type="password"
              inputMode="numeric"
              autoFocus
              value={pinValue}
              onChange={(e) => setPinValue(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && submitPin()}
            />
            {pinError && <div className="pin-error">{pinError}</div>}
            <div className="pin-modal-actions">
              <button className="btn" onClick={() => setShowPinModal(false)}>
                Cancel
              </button>
              <button className="btn btn-primary" onClick={submitPin}>
                Unlock
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
