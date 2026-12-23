import { can, requireUser } from "@/lib/server/auth";
import { ActionButton, ClaudeForm, PasswordForm, ProfileForm } from "@/components/admin/Forms";
import { changePassword, connectClaude, disconnectClaude, updateProfile } from "./actions";
import { listTokens } from "@/lib/server/tokens";
import { logout } from "@/app/login/actions";
import { ROLE_HELP, ROLE_LABEL, ago, fmtDate } from "@/lib/format";

export default async function AccountPage() {
  const me = await requireUser();
  const tokens = await listTokens(me.id);
  return (
    <>
      <div className="a-head">
        <div>
          <h1>My account</h1>
          <p>{me.email} · {ROLE_LABEL[me.role]}: {ROLE_HELP[me.role].toLowerCase()}.</p>
        </div>
        <form action={logout}><button className="btn ghost" type="submit">Sign out</button></form>
      </div>

      <div className="grid2">
        <section className="panel">
          <div className="panel-head"><h2>Password</h2>{me.mustChangePassword && <span className="st s-draft">Temporary</span>}</div>
          <PasswordForm action={changePassword} />
        </section>
        <div style={{ display: "grid", gap: 16, alignContent: "start" }}>
          <section className="panel">
            <div className="panel-head"><h2>Profile</h2></div>
            <ProfileForm action={updateProfile} name={me.name} />
          </section>
        </div>
      </div>

      <section className="panel claude-panel">
        <div className="panel-head"><h2>Connect Claude</h2></div>
        <p className="muted">
          Let Claude help run the website as you: plan Reels, add videos and gifts, and write letters. It can never email the
          list, manage the team or change passwords.
        </p>
        {tokens.map((t) => (
          <div className="conn" key={t.id}>
            <div>
              <b>{t.name}</b>
              <small>
                {t.scope === "write" ? "Can make changes" : "Read only"} · {t.lastUsedAt ? `used ${ago(t.lastUsedAt).toLowerCase()}` : "not used yet"} · expires {fmtDate(t.expiresAt)}
              </small>
            </div>
            <ActionButton action={disconnectClaude} fields={{ id: t.id }} label="Disconnect" confirm="Disconnect it?" pendingLabel="Removing…" />
          </div>
        ))}
        <ClaudeForm action={connectClaude} canWrite={can(me, "editor")} />
      </section>
    </>
  );
}
