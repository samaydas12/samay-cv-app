"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Parses strings like "▲ 27% throughput" into { arrow, value, suffix, label }
 * and animates the numeric part counting up when scrolled into view.
 */
export default function StatCounter({ text }) {
  const ref = useRef(null);
  const [display, setDisplay] = useState(0);
  const match = text.match(/([▲▼])\s*(\d+(?:\.\d+)?)\s*%?\s*(.*)/);
  const arrow = match ? match[1] : "";
  const targetValue = match ? parseFloat(match[2]) : 0;
  const label = match ? match[3] : text;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReducedMotion) {
      setDisplay(targetValue);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          const duration = 1100;
          const start = performance.now();
          function tick(now) {
            const progress = Math.min(1, (now - start) / duration);
            const eased = 1 - Math.pow(1 - progress, 3);
            setDisplay(Math.round(targetValue * eased * 10) / 10);
            if (progress < 1) requestAnimationFrame(tick);
          }
          requestAnimationFrame(tick);
          observer.disconnect();
        }
      },
      { threshold: 0.4 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [targetValue]);

  return (
    <div className="stat-counter" ref={ref}>
      <div className="stat-counter-value">
        <span className={`stat-arrow ${arrow === "▲" ? "up" : "down"}`}>{arrow}</span>
        {display}%
      </div>
      <div className="stat-counter-label">{label}</div>
    </div>
  );
}
