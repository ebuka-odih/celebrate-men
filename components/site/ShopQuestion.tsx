"use client";
import { useActionState, useEffect, useState } from "react";
import { pickShopIdea } from "@/app/actions";
import { SHOP_IDEAS } from "@/lib/content";

const KEY = "cm_shop_idea"; // browser storage: this visitor has already answered

/** Asks which product people would buy, before we make any. Totals show in the dashboard under Gift store. */
export function ShopQuestion() {
  const [state, action, pending] = useActionState(pickShopIdea, {});
  const [answered, setAnswered] = useState(false);

  useEffect(() => {
    try {
      if (state.ok) localStorage.setItem(KEY, "1");
      else if (localStorage.getItem(KEY)) setAnswered(true);
    } catch {}
  }, [state]);

  if (answered) return null;
  return (
    <section className="ask" aria-labelledby="ask-title">
      <h2 id="ask-title">Which would you buy for him?</h2>
      <p>We are choosing what to make first. None of these are on sale yet.</p>
      {!state.ok && (
        <form className="ask-opts" action={action}>
          {SHOP_IDEAS.map((i) => (
            <button className="btn ghost" key={i.id} type="submit" name="idea" value={i.id} disabled={pending}>{i.name}</button>
          ))}
        </form>
      )}
      <p className={`form-msg${state.error ? " err" : ""}`} aria-live="polite">{state.error || state.message}</p>
    </section>
  );
}
