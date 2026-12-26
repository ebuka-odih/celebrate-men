"use client";
import { useEffect, useRef, useState } from "react";
import { LETTER_KEY, LetterForm } from "./LetterForm";

/*
  Offers the weekly letter once, when a visitor looks about to leave:
  - with a mouse: the pointer leaves through the top of the page, towards the tabs or the back button;
  - on a touch screen, which has no such signal: a fast scroll back up after reading well down the page.
  Closing it hides it for 30 days. Signing up, here or in the page's own form, hides it for good.
*/

const ARM_AFTER = 5_000; // ms on the page before it may show
const HIDE_FOR = 30 * 864e5;

function allowed() {
  try {
    const v = localStorage.getItem(LETTER_KEY);
    return v !== "joined" && !(Number(v) > Date.now() - HIDE_FOR);
  } catch {
    return false; // Storage is blocked, so a "no" couldn't be remembered: don't ask.
  }
}

export function LeavePopup() {
  const ref = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [joined, setJoined] = useState(false);

  useEffect(() => {
    if (!allowed()) return;
    const started = Date.now();
    let done = false;
    let deepest = 0;
    let last = { y: window.scrollY, t: 0 };
    let turn = last; // where the current upward scroll began
    let clicked = 0;
    // Asked each time, not once at load: a tablet can gain or lose a mouse.
    const touch = () => window.matchMedia("(pointer: coarse)").matches;

    const show = () => {
      const typing = document.activeElement?.matches("input, textarea, select");
      if (done || typing || Date.now() - started < ARM_AFTER || !allowed()) return;
      done = true;
      setOpen(true);
    };
    const onOut = (e: MouseEvent) => {
      if (!e.relatedTarget && e.clientY <= 0 && !touch()) show();
    };
    const onScroll = () => {
      const y = window.scrollY;
      if (y === last.y) return; // browsers can report one position twice
      const now = Date.now();
      deepest = Math.max(deepest, y);
      if (y > last.y) turn = { y, t: now };
      // First movement after a pause. Slow phones can report a whole flick as this one event.
      else if (now - last.t > 400) turn = { y: last.y, t: now };
      else if (now - turn.t > 400) turn = { y, t: now };
      last = { y, t: now };
      // A tapped menu link also scrolls up fast; that isn't leaving.
      if (turn.y - y > 350 && deepest > 1200 && now - clicked > 2000 && touch()) show();
    };
    const onClick = () => (clicked = Date.now());

    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("click", onClick, true);
    document.addEventListener("mouseout", onOut);
    return () => {
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("mouseout", onOut);
    };
  }, []);

  useEffect(() => {
    if (open && !ref.current?.open) ref.current?.showModal();
  }, [open]);

  if (!open) return null;
  const close = () => ref.current?.close();
  return (
    <dialog
      ref={ref}
      className="leave"
      aria-labelledby="leave-title"
      onClick={(e) => e.target === e.currentTarget && close()}
      onClose={() => {
        try {
          if (localStorage.getItem(LETTER_KEY) !== "joined") localStorage.setItem(LETTER_KEY, String(Date.now()));
        } catch {}
        setOpen(false);
      }}
    >
      <div className="leave-in">
        <h2 id="leave-title">Before you go</h2>
        <p className="sub">One honest letter a week, for men and the people who love them.</p>
        <LetterForm source="popup" onJoined={() => setJoined(true)} />
        <button type="button" className="linklike" onClick={close}>{joined ? "Close" : "No thanks"}</button>
      </div>
    </dialog>
  );
}
