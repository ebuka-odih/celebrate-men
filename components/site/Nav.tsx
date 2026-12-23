"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { INSTAGRAM } from "@/lib/content";
import { Mark } from "./Icons";

const LINKS = [
  { href: "#chapters", label: "Life chapters", note: "18 to 60" },
  { href: "#anatomy", label: "How a Reel works", note: "35 seconds" },
  { href: "#reels", label: "Reels", note: "Mon, Wed, Fri" },
  { href: "#watch", label: "Watch", note: "YouTube" },
  { href: "#store", label: "Gift shop", note: "Amazon, Walmart" },
  { href: "#letter", label: "The letter", note: "Weekly" },
];

export function Nav() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <header className="nav">
        <div className="nav-in">
          <Link className="mark" href="/" aria-label="Celebrate Men, home">
            <Mark />
            Celebrate Men
          </Link>
          <nav className="links" aria-label="Main">
            {LINKS.slice(0, 4).map((l) => (
              <a key={l.href} href={l.href}>{l.label}</a>
            ))}
          </nav>
          <a className="btn cta" href={INSTAGRAM} target="_blank" rel="noopener noreferrer">
            Follow on Instagram
          </a>
          <button
            className="round menu-btn"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="sheet"
            onClick={() => setOpen(!open)}
          >
            <svg viewBox="0 0 20 20" aria-hidden="true">
              {open ? (
                <path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              ) : (
                <path d="M3 7h14M3 13h14" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              )}
            </svg>
          </button>
        </div>
      </header>
      <div id="sheet" className={`sheet${open ? " open" : ""}`} aria-hidden={!open}>
        {LINKS.map((l) => (
          <a key={l.href} className="big" href={l.href} onClick={() => setOpen(false)} tabIndex={open ? 0 : -1}>
            {l.label}
            <small>{l.note}</small>
          </a>
        ))}
        <div className="foot">
          <a className="btn" href={INSTAGRAM} target="_blank" rel="noopener noreferrer" tabIndex={open ? 0 : -1}>
            Follow @celebrate.men
          </a>
        </div>
      </div>
    </>
  );
}
