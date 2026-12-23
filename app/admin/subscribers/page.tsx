import Link from "next/link";
import { can, requireUser } from "@/lib/server/auth";
import { listSubscribers, subscriberGrowth } from "@/lib/server/queries";
import { Spark } from "@/components/admin/Charts";
import { ActionButton } from "@/components/admin/Forms";
import { setSubscriberStatus, deleteSubscriber } from "./actions";
import { STATUS_LABEL, fmtDate } from "@/lib/format";

const FILTERS = [
  { v: "", label: "All" },
  { v: "active", label: "Active" },
  { v: "unsubscribed", label: "Unsubscribed" },
];

export default async function SubscribersPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string }> }) {
  const user = await requireUser("editor");
  const owner = can(user, "owner");
  const { q = "", status = "" } = await searchParams;
  const [{ rows, sources }, growth] = await Promise.all([listSubscribers(q.slice(0, 100), status), subscriberGrowth()]);
  const total = growth[growth.length - 1]?.value ?? 0;
  const gained = total - (growth[0]?.value ?? 0);
  const sourceTotal = sources.reduce((a, s) => a + s.n, 0);
  const qs = (s: string) => `/admin/subscribers?${new URLSearchParams({ ...(q ? { q } : {}), ...(s ? { status: s } : {}) })}`;

  return (
    <>
      <div className="a-head">
        <div>
          <h1>Subscribers</h1>
          <p>People who signed up for the weekly letter on the website.</p>
        </div>
        {owner && total > 0 && (
          <div className="a-actions">
            <a className="btn ghost" href="/api/admin/subscribers/export">Export CSV</a>
          </div>
        )}
      </div>

      <div className="grid2 even">
        <section className="panel">
          <div className="panel-head">
            <h2>{total.toLocaleString("en-GB")} active</h2>
            <p>{gained > 0 ? `+${gained} in 12 weeks` : "Last 12 weeks"}</p>
          </div>
          {total > 0 ? <Spark values={growth.map((g) => g.value)} /> : <p className="muted">Nobody has signed up yet. The form is in the letter section of the website.</p>}
        </section>
        <section className="panel">
          <div className="panel-head"><h2>Where they come from</h2></div>
          {sourceTotal === 0 ? (
            <p className="muted">Sources appear after the first sign-ups.</p>
          ) : (
            <div className="bars">
              {sources.map((s) => {
                const p = Math.round((s.n / sourceTotal) * 100);
                return (
                  <div className="bar-row" key={s.source}>
                    <span className="n" style={{ textTransform: "capitalize" }}>{s.source}</span><span className="v">{s.n}</span>
                    <div className="track"><div className="fill" style={{ width: `${p}%` }} /></div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      <section className="panel">
        <div className="toolbar">
          <form method="get" action="/admin/subscribers" className="search-form">
            <label className="sr" htmlFor="sq">Search subscribers</label>
            <input id="sq" name="q" className="search" type="search" placeholder="Search by email, name or source" defaultValue={q} />
            {status && <input type="hidden" name="status" value={status} />}
          </form>
          <div className="seg" role="group" aria-label="Status">
            {FILTERS.map((f) => (
              <Link key={f.v} href={qs(f.v)} aria-current={status === f.v ? "true" : undefined} className={status === f.v ? "on" : ""}>{f.label}</Link>
            ))}
          </div>
        </div>
        {rows.length === 0 ? (
          <p className="empty">{q ? <>Nobody matches &ldquo;{q}&rdquo;. Try part of an email address.</> : "No subscribers here yet."}</p>
        ) : (
          <div className="tbl-wrap">
            <table>
              <thead>
                <tr><th>Subscriber</th><th className="hide-sm">Source</th><th>Joined</th><th>Status</th>{owner && <th className="num"><span className="sr">Actions</span></th>}</tr>
              </thead>
              <tbody>
                {rows.map((s) => (
                  <tr key={s.id}>
                    <td className="who"><b>{s.email}</b>{s.name && <small>{s.name}</small>}</td>
                    <td className="hide-sm" style={{ textTransform: "capitalize" }}>{s.source}</td>
                    <td style={{ whiteSpace: "nowrap" }}>{fmtDate(s.createdAt)}</td>
                    <td><span className={`st s-${s.status}`}>{STATUS_LABEL[s.status]}</span></td>
                    {owner && (
                      <td className="num">
                        <div className="row-actions">
                          <ActionButton
                            action={setSubscriberStatus}
                            fields={{ id: s.id, status: s.status === "active" ? "unsubscribed" : "active" }}
                            label={s.status === "active" ? "Unsubscribe" : "Resubscribe"}
                          />
                          <ActionButton action={deleteSubscriber} fields={{ id: s.id }} label="Delete" confirm="Delete for good?" pendingLabel="Deleting…" />
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {rows.length >= 200 && <p className="muted" style={{ marginTop: 12 }}>Showing the newest 200. Search to find someone, or export the full list.</p>}
      </section>
    </>
  );
}
