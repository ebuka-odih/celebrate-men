"use client";
import { useEffect, useRef, useState } from "react";
import { REELS, chapterForAge, CHAPTERS } from "@/lib/content";
import { ReelCover } from "./ReelCover";
import { Plus } from "./Icons";

const TICKS = [18, 25, 30, 35, 40, 45, 50, 55, 60];
const pct = (v: number) => ((v - 18) / 42) * 100;

export function Hero() {
  const [age, setAge] = useState(18);
  const touched = useRef(false);

  // The page's one orchestrated motion: the marker walks from 18 to 34 on load.
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setAge(34);
      return;
    }
    let v = 18;
    const t = window.setInterval(() => {
      if (touched.current) return window.clearInterval(t);
      v += 1;
      setAge(v);
      if (v >= 34) window.clearInterval(t);
    }, 45);
    return () => window.clearInterval(t);
  }, []);

  const set = (v: number) => {
    touched.current = true;
    setAge(Math.max(18, Math.min(60, v)));
  };

  const ch = chapterForAge(age);
  const idx = CHAPTERS.indexOf(ch);
  const reels = REELS.filter((r) => r.chapter === idx);
  const reel = reels[age % reels.length];

  return (
    <section className="hero" id="top">
      <div className="wrap">
        <div className="hero-grid">
          <div>
            <h1>He did more than anyone said. Tell him.</h1>
            <p className="lede">
              Short, honest stories about good men, for the people who love them. Watch one, then tell him while he can hear it.
            </p>
            <div className="ctas">
              <a className="btn" href="#reels">Watch the Reels</a>
              <a className="btn ghost" href="#chapters">Find your chapter</a>
            </div>
            <div className="proof">
              <div><b>3 Reels</b>every week</div>
              <div><b>35 seconds</b>each</div>
              <div><b>18 to 60</b>three life chapters</div>
            </div>
          </div>
          <div className="phone-wrap">
            <div className="phone" aria-label={`Example Reel cover for ${ch.name}`} role="img">
              <div className="phone-screen">
                <ReelCover reel={reel} phone />
              </div>
              <div className="ui" aria-hidden="true">
                <span><i />Like</span>
                <span><i />Save</span>
                <span><i />Send</span>
              </div>
            </div>
          </div>
        </div>

        <div className="tape-block">
          <div className="tape-head">
            <h2>Where are you on the tape?</h2>
            <p>Drag the marker to your age, or use the arrow keys.</p>
          </div>
          <div className="tape">
            <div className="bands">
              {CHAPTERS.map((c) => (
                <div key={c.id} className={c.id === ch.id ? "" : "dim"}>
                  {c.name}
                  <span>{c.from} to {c.to}</span>
                </div>
              ))}
            </div>
            <div className="ticks" />
            <div className="nums" aria-hidden="true">
              {TICKS.map((n) => (
                <span key={n} style={{ left: `${pct(n)}%` }}>{n}</span>
              ))}
            </div>
            <div className="marker" style={{ left: `${pct(age)}%` }}>
              <b>{age === 60 ? "60+" : age}</b>
            </div>
            <label className="sr" htmlFor="age">Your age</label>
            <input
              id="age"
              type="range"
              min={18}
              max={60}
              value={age}
              aria-valuetext={`${age}, ${ch.name}`}
              onChange={(e) => set(+e.target.value)}
              onPointerDown={() => (touched.current = true)}
            />
          </div>
          <div className="readout" aria-live="polite">
            <div>
              <h3>{ch.name}</h3>
              <p className="meta">{ch.day}s at 8am UK, in the voice of {ch.voice}</p>
            </div>
            <div className="quote">
              <p className="line">{ch.lines[age % ch.lines.length]}</p>
              <div className="tags">
                {ch.themes.map((t) => (
                  <span className="chip" key={t}>{t}</span>
                ))}
              </div>
            </div>
            <div className="steppers">
              <button className="round" type="button" aria-label="One year younger" onClick={() => set(age - 1)}>
                <Plus minus />
              </button>
              <button className="round" type="button" aria-label="One year older" onClick={() => set(age + 1)}>
                <Plus />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
