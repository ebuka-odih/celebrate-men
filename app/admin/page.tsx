import Link from "next/link";
import { can, requireUser } from "@/lib/server/auth";
import { overviewData } from "@/lib/server/queries";
import { Spark } from "@/components/admin/Charts";
import { chapterOf, fmtDay, ago, STATUS_LABEL } from "@/lib/format";

const fmt = (n: number) => n.toLocaleString("en-GB");

function greeting() {
  const h = Number(new Date().toLocaleString("en-GB", { hour: "numeric", hour12: false, timeZone: "Europe/London" }));
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

export default async function Overview({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const user = await requireUser();
  const { denied } = await searchParams;
  const d = await overviewData();
  const editor = can(user, "editor");
  const toGo = Math.max(d.week.planned - d.week.posted, 0);

  return (
    <>
      {denied && <p className="form-error" style={{ marginBottom: 20 }}>That page is for owners. Ask an owner if you need access.</p>}
      <div className="a-head">
        <div>
          <h1>{greeting()}, {user.name.split(" ")[0]}</h1>
          <p>
            {d.week.planned === 0
              ? "Nothing is planned for this week yet."
              : `This week: ${d.week.posted} of ${d.week.planned} Reels posted${toGo ? `, ${toGo} to go` : ""}.`}
          </p>
        </div>
        {editor && (
          <div className="a-actions">
            <Link className="btn" href="/admin/content?new=1">Plan a Reel</Link>
          </div>
        )}
      </div>

      <div className="kpis">
        <div className="panel kpi lead">
          <div className="l">Letter subscribers</div>
          <div className="v">{fmt(d.subs.total)}</div>
          <div className="c">{d.subs.recent ? <><b>+{fmt(d.subs.recent)}</b> last 30 days</> : "No new sign-ups in 30 days"}</div>
        </div>
        <div className="panel kpi">
          <div className="l">Reels this week</div>
          <div className="v">{d.week.posted}<span className="of">/{d.week.planned}</span></div>
          <div className="c">posted of planned</div>
        </div>
        <div className="panel kpi">
          <div className="l">Ideas in the backlog</div>
          <div className="v">{fmt(d.ideas)}</div>
          <div className="c">not yet scripted</div>
        </div>
        <div className="panel kpi">
          <div className="l">Store items live</div>
          <div className="v">{d.store.live}<span className="of">/{d.store.all}</span></div>
          <div className="c">{d.store.all - d.store.live} in draft</div>
        </div>
      </div>

      <div className="grid2">
        <section className="panel">
          <div className="panel-head">
            <h2>Coming up</h2>
            <Link href="/admin/content">Open calendar</Link>
          </div>
          {d.upcoming.length === 0 ? (
            <div className="empty-state">
              <p>No Reels scheduled from today onwards.</p>
              {editor && <Link className="btn ghost sm" href="/admin/content?new=1">Plan the next Reel</Link>}
            </div>
          ) : (
            <div className="wk">
              {d.upcoming.map((c) => {
                const ch = chapterOf(c.chapter);
                return (
                  <div className="wk-row" key={c.id}>
                    <div className="wk-date">
                      <b>{c.publishOn ? new Date(c.publishOn).getUTCDate() : "–"}</b>
                      <small>{fmtDay(c.publishOn).split(" ")[0].replace(",", "")}</small>
                    </div>
                    <div>
                      <h3>{c.title}</h3>
                      <p className="ch-dot" style={{ ["--c" as string]: ch?.colour }}>{ch?.name}</p>
                    </div>
                    <span className={`st s-${c.status}`}>{STATUS_LABEL[c.status]}</span>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="panel">
          <div className="panel-head">
            <h2>Instagram</h2>
          </div>
          <div className="empty-state">
            <p>Followers, views and shares will show here once the Instagram account is connected.</p>
            <span className="st s-draft">Not connected</span>
          </div>
        </section>
      </div>

      <div className="grid2">
        <section className="panel">
          <div className="panel-head"><h2>Recent activity</h2></div>
          {d.recentActivity.length === 0 ? (
            <p className="muted">Changes made by the team will be listed here.</p>
          ) : (
            <ul className="feed">
              {d.recentActivity.map((a) => (
                <li key={a.id}>
                  <span><b>{a.who ?? "Someone"}</b> {a.action.charAt(0).toLowerCase() + a.action.slice(1)}{a.detail ? <>: <em>{a.detail}</em></> : null}</span>
                  <time>{ago(a.at)}</time>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="panel">
          <div className="panel-head"><h2>Subscriber growth</h2><Link href="/admin/subscribers">View all</Link></div>
          {d.subs.total === 0 ? (
            <p className="muted">Sign-ups from the website&apos;s letter form will appear here.</p>
          ) : (
            <>
              <Spark values={d.growth.map((g) => g.value)} />
              <p className="muted" style={{ marginTop: 8 }}>Last 12 weeks</p>
              <ul className="feed" style={{ marginTop: 12 }}>
                {d.recentSubs.map((s) => (
                  <li key={s.id}><span>{s.email}</span><time>{ago(s.createdAt)}</time></li>
                ))}
              </ul>
            </>
          )}
        </section>
      </div>
    </>
  );
}
