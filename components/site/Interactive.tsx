"use client";
import { useRef, useState } from "react";
import { REELS, REEL_STEPS, INSTAGRAM } from "@/lib/content";
import { ReelCover } from "./ReelCover";
import { Arrow } from "./Icons";

const secs = [3, 7, 12, 6, 7];

export function Anatomy() {
  const [i, setI] = useState(0);
  const s = REEL_STEPS[i];
  return (
    <div>
      <div className="anatomy-bar" role="group" aria-label="The five beats of a Reel">
        {REEL_STEPS.map((st, k) => (
          <button
            key={st.name}
            type="button"
            style={{ flex: secs[k] }}
            aria-pressed={k === i}
            data-short={st.name.replace("The ", "")}
            onClick={() => setI(k)}
            onMouseEnter={() => setI(k)}
          >
            {st.name}
          </button>
        ))}
      </div>
      <div className="anatomy-scale" aria-hidden="true">
        <span>0s</span><span>10s</span><span>20s</span><span>35s</span>
      </div>
      <div className="anatomy-detail" aria-live="polite">
        <span className="t">{s.t}</span>
        <div>
          <h3>{s.name}</h3>
          <p>{s.text}</p>
        </div>
      </div>
    </div>
  );
}

export function ReelRail() {
  const ref = useRef<HTMLDivElement>(null);
  const move = (d: number) => {
    const el = ref.current;
    if (!el) return;
    const w = (el.firstElementChild as HTMLElement | null)?.getBoundingClientRect().width ?? 260;
    el.scrollBy({ left: d * (w + 18), behavior: "smooth" });
  };
  return (
    <>
      <div
        className="rail"
        ref={ref}
        tabIndex={0}
        aria-label="Example Reels"
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") { e.preventDefault(); move(1); }
          if (e.key === "ArrowLeft") { e.preventDefault(); move(-1); }
        }}
      >
        {REELS.map((r, k) => (
          <a key={k} className="reel" href={INSTAGRAM} target="_blank" rel="noopener noreferrer">
            <ReelCover reel={r} />
          </a>
        ))}
      </div>
      <div className="rail-foot">
        <p className="note">Titles shown are examples. The latest Reels are on Instagram.</p>
        <div className="steppers">
          <button className="round" type="button" aria-label="Previous Reels" onClick={() => move(-1)}><Arrow dir="left" /></button>
          <button className="round" type="button" aria-label="Next Reels" onClick={() => move(1)}><Arrow /></button>
        </div>
      </div>
    </>
  );
}

export function CopyLink() {
  const [msg, setMsg] = useState("");
  const copy = async () => {
    const url = window.location.origin;
    try {
      await navigator.clipboard.writeText(url);
      setMsg("Link copied. Now send it to him.");
    } catch {
      setMsg(`Copy this link: ${url}`);
    }
  };
  return (
    <>
      <div className="row">
        <button className="btn dark" type="button" onClick={copy}>Copy the link</button>
        <a className="btn ghost" href={INSTAGRAM} target="_blank" rel="noopener noreferrer">Share a Reel</a>
      </div>
      <p className="msg" aria-live="polite">{msg}</p>
    </>
  );
}
