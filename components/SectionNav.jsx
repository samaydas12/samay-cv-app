"use client";

import { useEffect, useState } from "react";

const LINKS = [
  { id: "hero", label: "Home" },
  { id: "credentials", label: "Education" },
  { id: "experience", label: "Experience" },
  { id: "stack", label: "Skills" },
  { id: "projects", label: "Projects" },
  { id: "achievements", label: "Achievements" },
  { id: "contact", label: "Contact" },
];

export default function SectionNav() {
  const [active, setActive] = useState("hero");

  useEffect(() => {
    const sections = LINKS.map((l) => document.getElementById(l.id)).filter(Boolean);
    if (sections.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActive(entry.target.id);
          }
        });
      },
      { rootMargin: "-45% 0px -50% 0px", threshold: 0 }
    );

    sections.forEach((s) => observer.observe(s));
    return () => observer.disconnect();
  }, []);

  function handleClick(e, id) {
    e.preventDefault();
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <nav className="section-nav">
      {LINKS.map((l) => (
        <a key={l.id} href={`#${l.id}`} className={active === l.id ? "active" : ""} onClick={(e) => handleClick(e, l.id)}>
          {l.label}
        </a>
      ))}
    </nav>
  );
}
