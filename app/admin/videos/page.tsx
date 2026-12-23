import { desc } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { can, requireUser } from "@/lib/server/auth";
import { CHANNELS } from "@/lib/content";
import { ActionButton, VideoForm } from "@/components/admin/Forms";
import { addVideo, deleteVideo } from "./actions";
import { fmtDate } from "@/lib/format";

export default async function VideosPage() {
  const me = await requireUser();
  const editor = can(me, "editor");
  const db = await getDb();
  const rows = await db.select().from(schema.videos).orderBy(desc(schema.videos.createdAt)).limit(200);
  const name = (id: string) => CHANNELS.find((c) => c.id === id)?.name ?? id;

  return (
    <>
      <div className="a-head">
        <div>
          <h1>Videos</h1>
          <p>YouTube videos shown in the Watch section of the website. The newest 6 for each channel appear there.</p>
        </div>
      </div>
      <div className="grid2">
        {editor && (
          <section className="panel">
            <div className="panel-head"><h2>Add a video</h2></div>
            <VideoForm action={addVideo} channels={CHANNELS.map((c) => ({ id: c.id, name: c.name }))} />
          </section>
        )}
        <section className="panel">
          <div className="panel-head"><h2>On the website</h2><p>{rows.length} videos</p></div>
          {rows.length === 0 ? (
            <p className="empty">No videos yet. Until you add some, the website shows a Subscribe card for each channel.</p>
          ) : (
            rows.map((v) => (
              <div className="conn" key={v.id}>
                <div>
                  <b><a href={`https://www.youtube.com/watch?v=${v.youtubeId}`} target="_blank" rel="noopener noreferrer">{v.title}</a></b>
                  <small>{name(v.channel)}{v.isShort ? " · Short" : ""} · added {fmtDate(v.createdAt)}</small>
                </div>
                {editor && <ActionButton action={deleteVideo} fields={{ id: v.id }} label="Remove" confirm="Remove it?" pendingLabel="Removing…" />}
              </div>
            ))
          )}
        </section>
      </div>
    </>
  );
}
