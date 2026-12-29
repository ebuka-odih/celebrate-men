import { can, requireUser } from "@/lib/server/auth";
import { listProducts, shopIdeaVotes } from "@/lib/server/queries";
import { ActionButton, AddProductDialog, EditProductDialog } from "@/components/admin/Forms";
import { saveProduct, setProductStatus, deleteProduct } from "./actions";
import { STATUS_LABEL, chapterOf } from "@/lib/format";
import { SHOP_IDEAS } from "@/lib/content";
import { retailer } from "@/lib/media";

export default async function StorePage() {
  const user = await requireUser();
  const editor = can(user, "editor");
  const [items, votes] = await Promise.all([listProducts(), shopIdeaVotes()]);
  const live = items.filter((p) => p.status === "live").length;

  return (
    <>
      <div className="a-head">
        <div>
          <h1>Gift store</h1>
          <p>Free guides and gift picks for the website. {items.length > 0 && `${live} live, ${items.length - live} in draft.`}</p>
        </div>
        {editor && (
          <div className="a-actions">
            <AddProductDialog action={saveProduct} />
          </div>
        )}
      </div>

      <section className="panel">
        {items.length === 0 ? (
          <div className="empty-state big">
            <h2>No items yet</h2>
            <p>Add a free guide or a gift pick. New items start as drafts, so nothing appears on the website until you publish it.</p>
          </div>
        ) : (
          <div className="tbl-wrap">
            <table>
              <thead>
                <tr><th>Item</th><th className="hide-sm">Chapter</th><th className="num">Clicks</th><th>Status</th>{editor && <th className="num"><span className="sr">Actions</span></th>}</tr>
              </thead>
              <tbody>
                {items.map((p) => {
                  const ch = chapterOf(p.chapter);
                  return (
                    <tr key={p.id}>
                      <td className="who">
                        <b>{p.url ? <a href={p.url} target="_blank" rel="noopener noreferrer">{p.name}</a> : p.name}</b>
                        <small>{[p.kind, retailer(p.url), p.price, p.kind !== "Free guide" && !p.imageUrl && "No photo"].filter(Boolean).join(" · ")}{p.description ? `. ${p.description}` : ""}</small>
                      </td>
                      <td className="hide-sm">{ch ? <span className="ch-dot" style={{ ["--c" as string]: ch.colour }}>{ch.name}</span> : "Any"}</td>
                      <td className="num">{p.clicks.toLocaleString("en-GB")}</td>
                      <td><span className={`st s-${p.status}`}>{STATUS_LABEL[p.status]}</span></td>
                      {editor && (
                        <td className="num">
                          <div className="row-actions">
                            <EditProductDialog
                              action={saveProduct}
                              item={{ id: p.id, name: p.name, kind: p.kind, description: p.description, url: p.url, chapter: p.chapter, price: p.price, imageUrl: p.imageUrl }}
                            />
                            <ActionButton action={setProductStatus} fields={{ id: p.id, status: p.status === "live" ? "draft" : "live" }} label={p.status === "live" ? "Unpublish" : "Publish"} />
                            <ActionButton action={deleteProduct} fields={{ id: p.id }} label="Delete" confirm="Delete for good?" pendingLabel="Deleting…" />
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
      <p className="muted" style={{ marginTop: 14 }}>Published items appear in the shop on the website. Clicks count each time someone follows a Buy link.</p>

      <section className="panel" style={{ marginTop: 24 }}>
        <h2>Which would you buy for him?</h2>
        <p className="muted">Answers from the shop page. One tap each, so treat them as a hint, not sales.</p>
        <div className="tbl-wrap">
          <table>
            <thead><tr><th>Idea</th><th className="num">Answers</th></tr></thead>
            <tbody>
              {SHOP_IDEAS.map((i) => (
                <tr key={i.id}><td>{i.name}</td><td className="num">{(votes[i.id] ?? 0).toLocaleString("en-GB")}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
