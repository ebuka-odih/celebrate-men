"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CHAPTERS } from "@/lib/content";
import { STATUS_LABEL, chapterOf, fmtDay } from "@/lib/format";
import { saveItem, setStatus, deleteItem } from "@/app/admin/content/actions";
import { AutoSelect, ContentForm, type ContentFormItem } from "./Forms";

const STATUSES = ["idea", "scripted", "editing", "scheduled", "posted"] as const;
type Item = ContentFormItem & { id: string; title: string; chapter: string; status: string; publishOn: string; ownerName: string | null };

export function ContentBoard({
  items, team, canEdit, startNew,
}: {
  items: Item[]; team: { id: string; name: string }[]; canEdit: boolean; startNew: boolean;
}) {
  const [view, setView] = useState<"board" | "list">("board");
  const [chapter, setChapter] = useState<string | null>(null);
  const [editing, setEditing] = useState<Item | "new" | null>(startNew && canEdit ? "new" : null);
  const dlg = useRef<HTMLDialogElement>(null);
  const router = useRouter();

  useEffect(() => {
    if (editing && !dlg.current?.open) dlg.current?.showModal();
    if (!editing && dlg.current?.open) dlg.current.close();
  }, [editing]);

  const close = useCallback(() => {
    setEditing(null);
    if (startNew) router.replace("/admin/content");
  }, [router, startNew]);

  const shown = items.filter((c) => !chapter || c.chapter === chapter);
  const statusOptions = STATUSES.map((s) => ({ value: s, label: STATUS_LABEL[s] }));

  return (
    <>
      <div className="a-head">
        <div>
          <h1>Content calendar</h1>
          <p>Three Reels a week at 8am UK: Monday Tell him, Wednesday Good men, Friday For him.</p>
        </div>
        {canEdit && (
          <div className="a-actions">
            <button className="btn" type="button" onClick={() => setEditing("new")}>New Reel</button>
          </div>
        )}
      </div>

      <div className="toolbar">
        <div className="seg" role="group" aria-label="View">
          <button type="button" aria-pressed={view === "board"} onClick={() => setView("board")}>Board</button>
          <button type="button" aria-pressed={view === "list"} onClick={() => setView("list")}>List</button>
        </div>
        <div className="seg" role="group" aria-label="Chapter">
          <button type="button" aria-pressed={chapter === null} onClick={() => setChapter(null)}>All chapters</button>
          {CHAPTERS.map((c) => (
            <button type="button" key={c.id} aria-pressed={chapter === c.id} onClick={() => setChapter(c.id)}>{c.name}</button>
          ))}
        </div>
      </div>

      {items.length === 0 ? (
        <section className="panel empty-state big">
          <h2>The calendar is empty</h2>
          <p>Add the first Reel idea. You can give it a date and move it through Scripted, Editing and Scheduled as it takes shape.</p>
          {canEdit && <button className="btn" type="button" onClick={() => setEditing("new")}>Add the first Reel</button>}
        </section>
      ) : view === "board" ? (
        <div className="board">
          {STATUSES.map((s) => {
            const col = shown.filter((c) => c.status === s);
            return (
              <section className="col" key={s} aria-label={STATUS_LABEL[s]}>
                <div className="col-head"><b>{STATUS_LABEL[s]}</b><span>{col.length}</span></div>
                {col.map((c) => {
                  const ch = chapterOf(c.chapter);
                  return (
                    <article className="card" key={c.id}>
                      <span className="ch-dot" style={{ ["--c" as string]: ch?.colour, fontSize: 13, color: "var(--soft)" }}>{ch?.name}</span>
                      {canEdit ? (
                        <button type="button" className="card-title" onClick={() => setEditing(c)}>{c.title}</button>
                      ) : (
                        <h3>{c.title}</h3>
                      )}
                      <div className="meta">
                        <span>{c.publishOn ? fmtDay(c.publishOn) : "No date"}</span>
                        {c.ownerName && <span className="av" title={c.ownerName}>{c.ownerName[0]}</span>}
                      </div>
                      {canEdit && (
                        <AutoSelect action={setStatus} id={c.id} name="status" value={c.status} options={statusOptions} label={`Status of ${c.title}`} />
                      )}
                    </article>
                  );
                })}
                {canEdit && s === "idea" && (
                  <button className="add" type="button" onClick={() => setEditing("new")}>Add an idea</button>
                )}
              </section>
            );
          })}
        </div>
      ) : (
        <section className="panel">
          <div className="tbl-wrap">
            <table>
              <thead>
                <tr><th>Date</th><th>Reel</th><th className="hide-sm">Chapter</th><th className="hide-sm">Owner</th><th>Status</th></tr>
              </thead>
              <tbody>
                {shown.map((c) => {
                  const ch = chapterOf(c.chapter);
                  return (
                    <tr key={c.id}>
                      <td style={{ whiteSpace: "nowrap" }}>{c.publishOn ? fmtDay(c.publishOn) : "No date"}</td>
                      <td>{canEdit ? <button type="button" className="link-btn" onClick={() => setEditing(c)}>{c.title}</button> : c.title}</td>
                      <td className="hide-sm"><span className="ch-dot" style={{ ["--c" as string]: ch?.colour }}>{ch?.name}</span></td>
                      <td className="hide-sm">{c.ownerName ?? "–"}</td>
                      <td><span className={`st s-${c.status}`}>{STATUS_LABEL[c.status]}</span></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <dialog ref={dlg} className="dlg" onClose={() => editing && close()} aria-label={editing === "new" ? "New Reel" : "Edit Reel"}>
        <div className="dlg-head">
          <h2>{editing === "new" ? "New Reel" : "Edit Reel"}</h2>
          <button type="button" className="round" aria-label="Close" onClick={close}>
            <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
          </button>
        </div>
        {editing && (
          <ContentForm
            key={editing === "new" ? "new" : editing.id}
            action={saveItem}
            deleteAction={deleteItem}
            item={editing === "new" ? {} : editing}
            team={team}
            onDone={close}
          />
        )}
      </dialog>
    </>
  );
}
