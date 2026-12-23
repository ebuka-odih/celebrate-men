import { requireUser } from "@/lib/server/auth";
import { listTeam } from "@/lib/server/queries";
import { ActionButton, AutoSelect, MemberForm } from "@/components/admin/Forms";
import { addMember, changeRole, resetPassword, setActive } from "./actions";
import { ROLE_HELP, ROLE_LABEL, ago } from "@/lib/format";

const ROLE_OPTIONS = (["owner", "editor", "viewer"] as const).map((r) => ({ value: r, label: ROLE_LABEL[r] }));

export default async function TeamPage() {
  const me = await requireUser("owner");
  const team = await listTeam();

  return (
    <>
      <div className="a-head">
        <div>
          <h1>Team</h1>
          <p>Who can sign in to the dashboard, and what they can do.</p>
        </div>
      </div>

      <div className="grid2">
        <section className="panel">
          <div className="panel-head"><h2>{team.length} {team.length === 1 ? "person" : "people"}</h2></div>
          <div className="tbl-wrap">
            <table>
              <thead>
                <tr><th>Person</th><th>Role</th><th className="hide-sm">Last sign-in</th><th className="num"><span className="sr">Actions</span></th></tr>
              </thead>
              <tbody>
                {team.map((u) => {
                  const self = u.id === me.id;
                  return (
                    <tr key={u.id} className={u.active ? "" : "off"}>
                      <td className="who">
                        <b>{u.name}{self && <span className="you">You</span>}</b>
                        <small>{u.email}</small>
                        {!u.active && <span className="st s-unsubscribed" style={{ marginTop: 6 }}>Switched off</span>}
                        {u.active && u.mustChangePassword && <span className="st s-draft" style={{ marginTop: 6 }}>Temporary password</span>}
                      </td>
                      <td>
                        {self ? ROLE_LABEL[u.role] : (
                          <AutoSelect action={changeRole} id={u.id} name="role" value={u.role} options={ROLE_OPTIONS} label={`Role for ${u.name}`} />
                        )}
                      </td>
                      <td className="hide-sm" style={{ whiteSpace: "nowrap" }}>{ago(u.lastLoginAt)}</td>
                      <td className="num">
                        {!self && (
                          <div className="row-actions">
                            {u.active && <ActionButton action={resetPassword} fields={{ id: u.id }} label="Reset password" confirm="Reset it?" />}
                            <ActionButton
                              action={setActive}
                              fields={{ id: u.id, active: String(!u.active) }}
                              label={u.active ? "Switch off" : "Switch on"}
                              confirm={u.active ? "Sign them out?" : undefined}
                            />
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        <div style={{ display: "grid", gap: 16, alignContent: "start" }}>
          <section className="panel">
            <div className="panel-head"><h2>Add a team member</h2></div>
            <MemberForm action={addMember} />
          </section>
          <section className="panel">
            <div className="panel-head"><h2>Roles</h2></div>
            <dl className="roles-list">
              {(["owner", "editor", "viewer"] as const).map((r) => (
                <div key={r}><dt>{ROLE_LABEL[r]}</dt><dd>{ROLE_HELP[r]}</dd></div>
              ))}
            </dl>
          </section>
        </div>
      </div>
    </>
  );
}
