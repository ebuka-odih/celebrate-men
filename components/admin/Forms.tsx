"use client";
import { useActionState, useEffect, useRef, useState } from "react";
import type { FormState } from "@/lib/server/form";
import { CHAPTERS } from "@/lib/content";
import { STATUS_LABEL, ROLE_LABEL, ROLE_HELP } from "@/lib/format";

type Action = (s: FormState, fd: FormData) => Promise<FormState>;

export function Msg({ state }: { state: FormState }) {
  if (state.error) return <p className="form-error" role="alert">{state.error}</p>;
  if (state.message)
    return (
      <div className="form-ok" role="status">
        {state.message}
        {state.secret && <Secret value={state.secret} />}
      </div>
    );
  return null;
}

function Secret({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="secret">
      <code>{value}</code>
      <button
        type="button"
        className="btn ghost sm"
        onClick={async () => {
          try { await navigator.clipboard.writeText(value); setCopied(true); } catch { /* user can select it */ }
        }}
      >
        {copied ? "Copied" : "Copy"}
      </button>
    </div>
  );
}

/** A one-button form: hidden fields + submit. `confirm` turns it into a two-step button. */
export function ActionButton({
  action, fields, label, pendingLabel, className = "btn ghost sm", confirm, onSuccess,
}: {
  action: Action; fields: Record<string, string>; label: string; pendingLabel?: string; className?: string; confirm?: string; onSuccess?: () => void;
}) {
  const [state, run, pending] = useActionState(action, {});
  const [armed, setArmed] = useState(false);
  useEffect(() => { if (state.ok && onSuccess) onSuccess(); }, [state, onSuccess]);
  useEffect(() => { if (!armed) return; const t = setTimeout(() => setArmed(false), 4000); return () => clearTimeout(t); }, [armed]);
  return (
    <form action={run} className="inline-form" onSubmit={(e) => { if (confirm && !armed) { e.preventDefault(); setArmed(true); } }}>
      {Object.entries(fields).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      <button className={`${className}${armed ? " danger" : ""}`} type="submit" disabled={pending}>
        {pending ? pendingLabel ?? "Saving…" : armed ? confirm : label}
      </button>
      {state.error && <span className="inline-error" role="alert">{state.error}</span>}
      {state.secret && <Msg state={state} />}
    </form>
  );
}

/** A select that saves as soon as it changes. */
export function AutoSelect({
  action, id, name, value, options, label,
}: {
  action: Action; id: string; name: string; value: string; options: { value: string; label: string }[]; label: string;
}) {
  const [state, run, pending] = useActionState(action, {});
  const ref = useRef<HTMLFormElement>(null);
  return (
    <form action={run} ref={ref} className="inline-form">
      <input type="hidden" name="id" value={id} />
      <label className="sr" htmlFor={`${name}-${id}`}>{label}</label>
      <select
        id={`${name}-${id}`}
        name={name}
        defaultValue={value}
        disabled={pending}
        className="mini-select"
        onChange={() => ref.current?.requestSubmit()}
      >
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
      {state.error && <span className="inline-error" role="alert">{state.error}</span>}
    </form>
  );
}

/** Dialog wrapper with an opener button. */
export function Dialog({ title, opener, openerClass = "btn", children }: { title: string; opener: string; openerClass?: string; children: (close: () => void) => React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const close = () => { ref.current?.close(); setOpen(false); };
  return (
    <>
      <button type="button" className={openerClass} onClick={() => { setOpen(true); requestAnimationFrame(() => ref.current?.showModal()); }}>
        {opener}
      </button>
      {open && (
        <dialog ref={ref} className="dlg" onClose={() => setOpen(false)} aria-label={title}>
          <div className="dlg-head">
            <h2>{title}</h2>
            <button type="button" className="round" aria-label="Close" onClick={close}>
              <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
            </button>
          </div>
          {children(close)}
        </dialog>
      )}
    </>
  );
}

/* ---------- content ---------- */

export type ContentFormItem = {
  id?: string; title?: string; chapter?: string; status?: string; publishOn?: string; ownerId?: string | null; notes?: string | null; instagramUrl?: string | null;
};

export function ContentForm({
  action, deleteAction, item = {}, team, onDone,
}: {
  action: Action; deleteAction?: Action; item?: ContentFormItem; team: { id: string; name: string }[]; onDone?: () => void;
}) {
  const [state, run, pending] = useActionState(action, {});
  useEffect(() => { if (state.ok && onDone) onDone(); }, [state, onDone]);
  return (
    <div>
      <form action={run} className="stack-form">
        {item.id && <input type="hidden" name="id" value={item.id} />}
        <div className="field">
          <label htmlFor="c-title">Working title</label>
          <input id="c-title" name="title" defaultValue={item.title} required maxLength={140} placeholder="Tired is not the same as weak" />
        </div>
        <div className="form-grid">
          <div className="field">
            <label htmlFor="c-chapter">Chapter</label>
            <select id="c-chapter" name="chapter" defaultValue={item.chapter ?? "beginning"}>
              {CHAPTERS.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="c-date">Posting date</label>
            <input id="c-date" name="publishOn" type="date" defaultValue={item.publishOn} />
          </div>
          <div className="field">
            <label htmlFor="c-status">Status</label>
            <select id="c-status" name="status" defaultValue={item.status ?? "idea"}>
              {["idea", "scripted", "editing", "scheduled", "posted"].map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="c-owner">Owner</label>
            <select id="c-owner" name="ownerId" defaultValue={item.ownerId ?? ""}>
              <option value="">Nobody yet</option>
              {team.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </div>
        </div>
        <div className="field">
          <label htmlFor="c-notes">Notes</label>
          <textarea id="c-notes" name="notes" defaultValue={item.notes ?? ""} placeholder="Hook, story, closing line…" />
        </div>
        <div className="field">
          <label htmlFor="c-ig">Instagram link</label>
          <input id="c-ig" name="instagramUrl" type="url" defaultValue={item.instagramUrl ?? ""} placeholder="https://www.instagram.com/reel/…" />
          <small>Add it once the Reel is posted.</small>
        </div>
        <Msg state={state} />
        <div className="form-actions">
          <button className="btn" type="submit" disabled={pending}>{pending ? "Saving…" : item.id ? "Save changes" : "Add to calendar"}</button>
        </div>
      </form>
      {item.id && deleteAction && (
        <div className="danger-zone">
          <ActionButton action={deleteAction} fields={{ id: item.id }} label="Delete this Reel" confirm="Click again to delete" pendingLabel="Deleting…" onSuccess={onDone} />
        </div>
      )}
    </div>
  );
}

/* ---------- team ---------- */

export function MemberForm({ action }: { action: Action }) {
  const [state, run, pending] = useActionState(action, {});
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (state.ok) ref.current?.reset(); }, [state]);
  return (
    <form action={run} className="stack-form" ref={ref}>
      <div className="form-grid">
        <div className="field">
          <label htmlFor="m-name">Name</label>
          <input id="m-name" name="name" required autoComplete="off" />
        </div>
        <div className="field">
          <label htmlFor="m-email">Email</label>
          <input id="m-email" name="email" type="email" required autoComplete="off" />
        </div>
      </div>
      <fieldset className="roles">
        <legend>Role</legend>
        {(["editor", "viewer", "owner"] as const).map((r, i) => (
          <label key={r} className="role-opt">
            <input type="radio" name="role" value={r} defaultChecked={i === 0} />
            <span><b>{ROLE_LABEL[r]}</b><small>{ROLE_HELP[r]}</small></span>
          </label>
        ))}
      </fieldset>
      <Msg state={state} />
      <div className="form-actions">
        <button className="btn" type="submit" disabled={pending}>{pending ? "Adding…" : "Add team member"}</button>
      </div>
    </form>
  );
}

/* ---------- store ---------- */

export type ProductFormItem = {
  id: string; name: string; kind: string; description: string | null; url: string | null; chapter: string | null; price: string | null; imageUrl: string | null;
};

export function ProductForm({ action, item, onDone }: { action: Action; item?: ProductFormItem; onDone?: () => void }) {
  const [state, run, pending] = useActionState(action, {});
  const [photo, setPhoto] = useState(item?.imageUrl ?? "");
  const [broken, setBroken] = useState(false);
  useEffect(() => { if (state.ok && onDone) onDone(); }, [state, onDone]);
  return (
    <form action={run} className="stack-form">
      {item && <input type="hidden" name="id" value={item.id} />}
      <div className="field">
        <label htmlFor="p-name">Name</label>
        <input id="p-name" name="name" defaultValue={item?.name} required placeholder="The Weight field guide" />
      </div>
      <div className="form-grid">
        <div className="field">
          <label htmlFor="p-kind">Type</label>
          <select id="p-kind" name="kind" defaultValue={item?.kind ?? "Gift pick"}>
            <option>Free guide</option>
            <option>Gift pick</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="p-chapter">Chapter</label>
          <select id="p-chapter" name="chapter" defaultValue={item?.chapter ?? ""}>
            <option value="">Any chapter</option>
            {CHAPTERS.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
      </div>
      <div className="field">
        <label htmlFor="p-url">Link</label>
        <input id="p-url" name="url" type="url" defaultValue={item?.url ?? ""} placeholder="https://www.amazon.com/dp/… or https://www.walmart.com/ip/…" />
        <small>Where people go when they click it: the Amazon or Walmart product page, or a guide download. The button says &ldquo;Buy on Amazon&rdquo; or &ldquo;Buy on Walmart&rdquo; by itself.</small>
      </div>
      <div className="form-grid">
        <div className="field">
          <label htmlFor="p-price">Price (optional)</label>
          <input id="p-price" name="price" defaultValue={item?.price ?? ""} maxLength={30} placeholder="$24.99" />
        </div>
        <div className="field">
          <label htmlFor="p-img">Photo link</label>
          <input id="p-img" name="imageUrl" type="url" value={photo} onChange={(e) => { setPhoto(e.target.value.trim()); setBroken(false); }} placeholder="https://…jpg" />
          <small>Shown on the shop card. Right-click the product photo → Copy image address. The photo stays on the store&apos;s site; we only link to it.</small>
          {/^https?:\/\//.test(photo) && (broken
            ? <small className="photo-bad" role="alert">No photo loads from that link. Copy the address of the photo, not the page.</small>
            // eslint-disable-next-line @next/next/no-img-element
            : <img className="photo-preview" src={photo} alt="Photo preview" onError={() => setBroken(true)} />)}
        </div>
      </div>
      <div className="field">
        <label htmlFor="p-desc">Short description</label>
        <textarea id="p-desc" name="description" defaultValue={item?.description ?? ""} maxLength={400} />
      </div>
      <Msg state={state} />
      <div className="form-actions">
        <button className="btn" type="submit" disabled={pending}>{pending ? "Saving…" : item ? "Save changes" : "Add as draft"}</button>
      </div>
    </form>
  );
}

/* ---------- account ---------- */

export function PasswordForm({ action }: { action: Action }) {
  const [state, run, pending] = useActionState(action, {});
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (state.ok) ref.current?.reset(); }, [state]);
  return (
    <form action={run} className="stack-form" ref={ref}>
      <div className="field">
        <label htmlFor="pw-cur">Current password</label>
        <input id="pw-cur" name="current" type="password" autoComplete="current-password" required />
      </div>
      <div className="form-grid">
        <div className="field">
          <label htmlFor="pw-new">New password</label>
          <input id="pw-new" name="next" type="password" autoComplete="new-password" required minLength={10} />
          <small>At least 10 characters.</small>
        </div>
        <div className="field">
          <label htmlFor="pw-conf">Repeat new password</label>
          <input id="pw-conf" name="confirm" type="password" autoComplete="new-password" required />
        </div>
      </div>
      <Msg state={state} />
      <div className="form-actions">
        <button className="btn" type="submit" disabled={pending}>{pending ? "Saving…" : "Change password"}</button>
      </div>
    </form>
  );
}

export function ProfileForm({ action, name }: { action: Action; name: string }) {
  const [state, run, pending] = useActionState(action, {});
  return (
    <form action={run} className="stack-form">
      <div className="field">
        <label htmlFor="pf-name">Name</label>
        <input id="pf-name" name="name" defaultValue={name} required />
      </div>
      <Msg state={state} />
      <div className="form-actions">
        <button className="btn ghost" type="submit" disabled={pending}>{pending ? "Saving…" : "Save name"}</button>
      </div>
    </form>
  );
}

export function AddProductDialog({ action }: { action: Action }) {
  return (
    <Dialog title="Add a store item" opener="Add an item">
      {(close) => <ProductForm action={action} onDone={close} />}
    </Dialog>
  );
}

export function EditProductDialog({ action, item }: { action: Action; item: ProductFormItem }) {
  return (
    <Dialog title="Edit store item" opener="Edit" openerClass="btn ghost sm">
      {(close) => <ProductForm action={action} item={item} onDone={close} />}
    </Dialog>
  );
}

export function ClaudeForm({ action, canWrite }: { action: Action; canWrite: boolean }) {
  const [state, run, pending] = useActionState(action, {});
  return (
    <form action={run} className="stack-form claude-form">
      <div className="field">
        <label htmlFor="cl-name">Name this connection</label>
        <input id="cl-name" name="name" required minLength={2} maxLength={60} autoComplete="off" placeholder="My laptop" />
      </div>
      <div className="field">
        <label htmlFor="cl-scope">Claude can</label>
        <select id="cl-scope" name="scope" defaultValue={canWrite ? "write" : "read"}>
          {canWrite && <option value="write">Look and make changes</option>}
          <option value="read">Only look</option>
        </select>
      </div>
      <Msg state={state} />
      <div className="form-actions">
        <button className="btn ghost" type="submit" disabled={pending}>{pending ? "Connecting…" : "Connect Claude"}</button>
      </div>
    </form>
  );
}

/* ---------- letter ---------- */

/** Picks the morning a draft goes out by itself. */
export function ScheduleForm({ action, id, min }: { action: Action; id: string; min: string }) {
  const [state, run, pending] = useActionState(action, {});
  return (
    <form action={run} className="inline-form schedule-form">
      <input type="hidden" name="id" value={id} />
      <label className="sr" htmlFor={`sch-${id}`}>Day to send</label>
      <input id={`sch-${id}`} name="day" type="date" min={min} required className="mini-select" />
      <button className="btn ghost sm" type="submit" disabled={pending}>{pending ? "Saving…" : "Schedule"}</button>
      {state.error && <span className="inline-error" role="alert">{state.error}</span>}
    </form>
  );
}


export function LetterEditor({ action, letter, onDone }: { action: Action; letter?: { id: string; subject: string; body: string }; onDone?: () => void }) {
  const [state, run, pending] = useActionState(action, {});
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (!state.ok) return;
    if (!letter) ref.current?.reset();
    onDone?.();
  }, [state, letter, onDone]);
  const k = letter?.id ?? "new";
  return (
    <form action={run} className="stack-form" ref={ref}>
      {letter && <input type="hidden" name="id" value={letter.id} />}
      <div className="field">
        <label htmlFor={`l-subj-${k}`}>Subject</label>
        <input id={`l-subj-${k}`} name="subject" defaultValue={letter?.subject} required maxLength={150} placeholder="Tired is not the same as weak" />
      </div>
      <div className="field">
        <label htmlFor={`l-body-${k}`}>Letter</label>
        <textarea id={`l-body-${k}`} name="body" defaultValue={letter?.body} required rows={12} placeholder={"Write it like a note to one man.\n\nLeave a blank line between paragraphs. Links starting with https:// become clickable."} />
        <small>An unsubscribe link and the sign-up reason are added at the bottom automatically.</small>
      </div>
      <Msg state={state} />
      <div className="form-actions">
        <button className="btn" type="submit" disabled={pending}>{pending ? "Saving…" : letter ? "Save changes" : "Save draft"}</button>
      </div>
    </form>
  );
}

export function EditLetterDialog({ action, letter }: { action: Action; letter: { id: string; subject: string; body: string } }) {
  return (
    <Dialog title="Edit letter" opener="Edit" openerClass="btn ghost sm">
      {(close) => <LetterEditor action={action} letter={letter} onDone={close} />}
    </Dialog>
  );
}

/* ---------- videos ---------- */

export function VideoForm({ action, channels }: { action: Action; channels: { id: string; name: string }[] }) {
  const [state, run, pending] = useActionState(action, {});
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (state.ok) ref.current?.reset(); }, [state]);
  return (
    <form action={run} className="stack-form" ref={ref}>
      <div className="field">
        <label htmlFor="v-url">YouTube link</label>
        <input id="v-url" name="url" required placeholder="https://www.youtube.com/watch?v=… or /shorts/…" />
      </div>
      <div className="field">
        <label htmlFor="v-title">Title</label>
        <input id="v-title" name="title" required maxLength={140} placeholder="Call him before it is too late" />
      </div>
      <div className="field">
        <label htmlFor="v-channel">Channel</label>
        <select id="v-channel" name="channel" defaultValue={channels[0]?.id}>
          {channels.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>
      <Msg state={state} />
      <div className="form-actions">
        <button className="btn" type="submit" disabled={pending}>{pending ? "Adding…" : "Add to website"}</button>
      </div>
    </form>
  );
}
