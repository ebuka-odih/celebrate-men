"use client";
import { useActionState, useEffect, useId, useRef } from "react";
import { subscribe } from "@/app/actions";

/** Browser storage: "joined" after signing up, or the time the leaving popup was closed. */
export const LETTER_KEY = "cm_letter";

export function LetterForm({ source, onJoined }: { source?: "popup"; onJoined?: () => void }) {
  const [state, action, pending] = useActionState(subscribe, {});
  const id = useId();
  const joined = useRef(onJoined);
  joined.current = onJoined;

  useEffect(() => {
    if (!state.ok) return;
    try {
      localStorage.setItem(LETTER_KEY, "joined");
    } catch {}
    joined.current?.();
  }, [state]);

  return (
    <>
      <form className="form" action={action} noValidate>
        {source && <input type="hidden" name="source" value={source} />}
        <label className="sr" htmlFor={`${id}-email`}>Email address</label>
        <input className="input" id={`${id}-email`} name="email" type="email" placeholder="Email address" autoComplete="email" required />
        <div aria-hidden="true" style={{ position: "absolute", left: "-10000px", width: 1, height: 1, overflow: "hidden" }}>
          <label htmlFor={`${id}-company`}>Company</label>
          <input id={`${id}-company`} name="company" tabIndex={-1} autoComplete="off" />
        </div>
        <button className="btn" type="submit" disabled={pending}>{pending ? "Adding…" : "Get the letter"}</button>
      </form>
      <p className={`form-msg${state.error ? " err" : ""}`} aria-live="polite">
        {state.error || state.message || "The week's best Reel, one lesson to keep and a free guide. Leave whenever you like."}
      </p>
    </>
  );
}
