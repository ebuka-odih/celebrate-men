import { desc, eq, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { can, requireUser } from "@/lib/server/auth";
import { emailConfig } from "@/lib/server/email";
import { ActionButton, EditLetterDialog, LetterEditor, ScheduleForm } from "@/components/admin/Forms";
import { cancelSchedule, deleteLetter, saveLetter, scheduleLetter, sendLetter, sendTest } from "./actions";
import { fmtDate, fmtDay, isoDay } from "@/lib/format";

// Sending runs inside the request; give it room for a few thousand subscribers.
export const maxDuration = 300;

const STATUS: Record<string, { label: string; cls: string }> = {
  draft: { label: "Draft", cls: "s-draft" },
  sending: { label: "Sending", cls: "s-editing" },
  sent: { label: "Sent", cls: "s-posted" },
  failed: { label: "Stopped", cls: "s-unsubscribed" },
};

export default async function LetterPage() {
  const me = await requireUser("editor");
  const owner = can(me, "owner");
  const db = await getDb();
  const [letters, [{ n: active }]] = await Promise.all([
    db.select().from(schema.letters).orderBy(desc(schema.letters.createdAt)).limit(50),
    db.select({ n: sql<number>`count(*)::int` }).from(schema.subscribers).where(eq(schema.subscribers.status, "active")),
  ]);
  const { missing } = emailConfig();
  const canSchedule = owner && missing.length === 0 && !!process.env.CRON_SECRET;
  const tomorrow = isoDay(new Date(Date.now() + 864e5));

  return (
    <>
      <div className="a-head">
        <div>
          <h1>The letter</h1>
          <p>Write the weekly letter, send yourself a test, then send it to {active.toLocaleString("en-GB")} active subscribers.</p>
        </div>
      </div>

      {missing.length > 0 && (
        <section className="panel">
          <div className="panel-head"><h2>Email isn&apos;t connected yet</h2><span className="st s-draft">Setup needed</span></div>
          <p className="muted">
            You can write drafts now. To send, add <b>{missing.join(", ")}</b> to the environment variables (Vercel → Settings →
            Environment Variables, or <code>.env.local</code> on your computer), then redeploy. The README has the steps.
          </p>
        </section>
      )}

      <div className="grid2 even">
        <section className="panel">
          <div className="panel-head"><h2>New letter</h2></div>
          <LetterEditor action={saveLetter} />
        </section>

        <section className="panel">
          <div className="panel-head"><h2>Letters</h2><p>Newest first</p></div>
          {letters.length === 0 ? (
            <p className="empty">No letters yet. Your first draft will appear here.</p>
          ) : (
            letters.map((l) => {
              const st = STATUS[l.status] ?? STATUS.draft;
              const canSend = owner && missing.length === 0 && (l.status === "draft" || l.status === "failed" || l.status === "sending");
              return (
                <div className="conn letter-row" key={l.id}>
                  <div>
                    <b>{l.subject}</b>
                    <small>
                      {l.status === "sent" && l.sentAt ? `Sent ${fmtDate(l.sentAt)} to ${l.sentCount.toLocaleString("en-GB")}` : `Written ${fmtDate(l.createdAt)}`}
                      {l.status !== "sent" && l.sentCount > 0 && ` · ${l.sentCount} sent so far`}
                      {l.status === "draft" && l.scheduledFor && ` · goes out ${fmtDay(l.scheduledFor)}, morning`}
                    </small>
                    {l.lastError && <small className="inline-error">{l.lastError}</small>}
                    <div className="row-actions">
                      {l.status === "draft" && (
                        <EditLetterDialog action={saveLetter} letter={{ id: l.id, subject: l.subject, body: l.body }} />
                      )}
                      {missing.length === 0 && <ActionButton action={sendTest} fields={{ id: l.id }} label="Send me a test" pendingLabel="Sending…" />}
                      {canSend && (
                        <ActionButton
                          action={sendLetter}
                          fields={{ id: l.id }}
                          className="btn sm"
                          label={l.status === "draft" ? `Send to ${active}` : "Resume sending"}
                          confirm={`Click again to email ${active} people`}
                          pendingLabel="Sending…"
                        />
                      )}
                      {l.status === "draft" && <ActionButton action={deleteLetter} fields={{ id: l.id }} label="Delete" confirm="Delete draft?" pendingLabel="Deleting…" />}
                      {l.status === "draft" && l.scheduledFor && owner && (
                        <ActionButton action={cancelSchedule} fields={{ id: l.id }} label="Cancel schedule" />
                      )}
                      {l.status === "draft" && !l.scheduledFor && canSchedule && <ScheduleForm action={scheduleLetter} id={l.id} min={tomorrow} />}
                    </div>
                  </div>
                  <span className={`st ${l.status === "draft" && l.scheduledFor ? "s-scheduled" : st.cls}`}>{l.status === "draft" && l.scheduledFor ? "Scheduled" : st.label}</span>
                </div>
              );
            })
          )}
          {owner && missing.length === 0 && !process.env.CRON_SECRET && <p className="muted note-below">To schedule letters, add CRON_SECRET to the environment variables.</p>}
          {!owner && <p className="muted note-below">Only owners can send to the list. You can write drafts and send yourself tests.</p>}
        </section>
      </div>
    </>
  );
}
