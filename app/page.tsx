import type { Metadata } from "next";
import { AFFILIATE_NOTE, CHAPTERS, CHANNELS, PRODUCTS, FAQ } from "@/lib/content";
import { homeData } from "@/lib/server/public";
import { VideoCard } from "@/components/site/Videos";
import { GiftGrid } from "@/components/site/GiftGrid";
import Link from "next/link";
import { Nav } from "@/components/site/Nav";
import { Hero } from "@/components/site/Hero";
import { Anatomy, ReelRail, CopyLink } from "@/components/site/Interactive";
import { LetterForm } from "@/components/site/LetterForm";
import { LeavePopup } from "@/components/site/LeavePopup";
import { ProductIcon } from "@/components/site/Icons";
import { Footer } from "@/components/site/Footer";

export const metadata: Metadata = { alternates: { canonical: "/" } };
// Rebuilt at most every 5 minutes, and straight away when videos or shop items change in the dashboard.
export const revalidate = 300;

export default async function Home() {
  const { videos, products } = await homeData();
  return (
    <>
      <Nav />
      <main>
        <Hero />

        <nav className="week" aria-label="This week's Reels">
          {CHAPTERS.map((c) => (
            <a key={c.id} href="#chapters" style={{ ["--c" as string]: c.colour }}>
              <span className="day">{c.day.slice(0, 3)}</span>
              <b>{c.name}</b>
              <span>8am UK, ages {c.from} to {c.to}</span>
            </a>
          ))}
        </nav>

        <section className="band">
          <div className="wrap why">
            <h2 className="h2">Most men were taught to hold it in</h2>
            <div className="body">
              <p>
                Work, provide, protect, and say nothing about the cost. Celebrate Men exists to say the quiet part out loud:{" "}
                <strong>the lessons that usually arrive too late</strong>, told plainly, in thirty-five seconds, by someone who has been there.
              </p>
              <p>No lectures and no shouting. One true story, one turn, and one line worth keeping. Then you send it to the man who needs it.</p>
              <div className="pull">
                <div><b>1</b><span>lesson per Reel</span></div>
                <div><b>3</b><span>voices: brother, peer, elder</span></div>
                <div><b>0</b><span>lectures</span></div>
              </div>
            </div>
          </div>
        </section>

        <section className="band alt" id="anatomy">
          <div className="wrap">
            <div className="sec-head">
              <h2>How a Reel works</h2>
              <p>Every Reel follows the same five beats, so the lesson lands before the scroll moves on.</p>
            </div>
            <Anatomy />
          </div>
        </section>

        <section className="band" id="chapters">
          <div className="wrap">
            <div className="sec-head">
              <h2>Three chapters, three voices</h2>
              <p>One Reel for each stage of a man&apos;s life every week, spoken the way that man needs to hear it.</p>
            </div>
            <div className="chapters">
              {CHAPTERS.map((c) => (
                <article className="ch" key={c.id} style={{ ["--c" as string]: c.colour }}>
                  <div className="age">{c.from}–{c.to}</div>
                  <h3>{c.name}</h3>
                  <p className="when">{c.day}s at 8am UK, in the voice of {c.voice}</p>
                  <p className="d">{c.summary}</p>
                  <ul>
                    {c.lines.map((l) => <li key={l}>{l}</li>)}
                  </ul>
                  <div className="tags">
                    {c.themes.map((t) => <span className="chip" key={t}>{t}</span>)}
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="band alt" id="reels">
          <div className="wrap">
            <div className="sec-head">
              <h2>Thirty-five seconds, one truth</h2>
              <p>New Reels on Monday, Wednesday and Friday mornings. Each one ends with a name to send it to.</p>
            </div>
            <ReelRail />
          </div>
        </section>

        <section className="band" id="watch">
          <div className="wrap">
            <div className="sec-head">
              <h2>Watch on YouTube</h2>
              <p>Longer stories and Shorts from our two channels. Press play to watch here, or subscribe so you never miss one.</p>
            </div>
            {CHANNELS.map((ch) => {
              const list = videos.filter((v) => v.channel === ch.id).slice(0, 6);
              return (
                <div className="channel" key={ch.id}>
                  <div className="channel-head">
                    <div>
                      <h3>{ch.name}</h3>
                      <p>{ch.blurb}</p>
                    </div>
                    <a className="btn ghost" href={`${ch.url}?sub_confirmation=1`} target="_blank" rel="noopener noreferrer">Subscribe on YouTube</a>
                  </div>
                  {list.length > 0 ? (
                    <div className="vids">
                      {list.map((v) => <VideoCard key={v.id} id={v.youtubeId} title={v.title} short={v.isShort} />)}
                    </div>
                  ) : (
                    <a className="channel-empty" href={ch.url} target="_blank" rel="noopener noreferrer">
                      New videos are on the way. Visit {ch.name} on YouTube →
                    </a>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        <section className="band pass">
          <div className="wrap grid">
            <h2>Send this to the man who needs it</h2>
            <div>
              <p>Most men won&apos;t ask. A brother, a father, a friend who has gone quiet: one message can open the door.</p>
              <CopyLink />
            </div>
          </div>
        </section>

        <section className="band" id="store">
          <div className="wrap store">
            <div>
              <h2 className="h2">Gifts that say what he won&apos;t</h2>
              <p style={{ color: "var(--soft)", marginTop: 16, maxWidth: "34ch", fontSize: 18 }}>
                Free guides and chosen gifts for the men in your life, for the moments that matter.
              </p>
            </div>
            {products.length > 0 ? (
              <div>
                <GiftGrid products={products.slice(0, 8)} />
                {products.length > 8 && <p className="shop-more"><Link className="btn ghost" href="/shop">See all {products.length} gifts</Link></p>}
                <p className="note disclose">{AFFILIATE_NOTE}</p>
              </div>
            ) : (
              <div className="items">
                {PRODUCTS.map((p) => (
                  <div className="item" key={p.name}>
                    <ProductIcon kind={p.icon} />
                    <div>
                      <h3>{p.name}</h3>
                      <p>{p.text}</p>
                    </div>
                    <span className="tag">{p.tag}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        <section className="band alt">
          <div className="wrap faq">
            <h2 className="h2">Questions</h2>
            <div>
              {FAQ.map((f, i) => (
                <details key={f.q} open={i === 0}>
                  <summary>{f.q}</summary>
                  <p>{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="band letter" id="letter">
          <div className="wrap grid">
            <div>
              <h2 className="h2">One honest letter a week</h2>
              <p className="sub">Written for men, and for the people who love them.</p>
            </div>
            <div>
              <LetterForm />
            </div>
          </div>
        </section>
      </main>

      <Footer />
      <LeavePopup />
    </>
  );
}
