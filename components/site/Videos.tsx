"use client";
import { useState } from "react";

/*
  Click-to-play YouTube card. Shows only the thumbnail until the visitor presses play, so the page
  stays fast and YouTube sets no cookies until then (the player uses youtube-nocookie.com).
*/
export function VideoCard({ id, title, short }: { id: string; title: string; short?: boolean }) {
  const [playing, setPlaying] = useState(false);
  return (
    <figure className={`vid${short ? " short" : ""}`}>
      <div className="vid-frame">
        {playing ? (
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&modestbranding=1`}
            title={title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        ) : (
          <button type="button" className="vid-play" onClick={() => setPlaying(true)} aria-label={`Play: ${title}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`} alt="" loading="lazy" />
            <span className="vid-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z" fill="currentColor" /></svg>
            </span>
          </button>
        )}
      </div>
      <figcaption>{title}</figcaption>
    </figure>
  );
}
