"use client";
import { useActionState } from "react";
import { confirmUnsubscribe } from "./actions";

export function Confirm({ s, t }: { s: string; t: string }) {
  const [state, run, pending] = useActionState(confirmUnsubscribe, {});
  if (state.ok) return <p role="status">{state.message}</p>;
  return (
    <form action={run}>
      <input type="hidden" name="s" value={s} />
      <input type="hidden" name="t" value={t} />
      {state.error && <p role="alert">{state.error}</p>}
      <div className="actions">
        <button className="btn" type="submit" disabled={pending}>{pending ? "Removing…" : "Unsubscribe"}</button>
      </div>
    </form>
  );
}
