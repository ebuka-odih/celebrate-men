import { CHAPTERS, type Reel } from "@/lib/content";

/* A small painted scene per chapter: dawn road, lit windows at night, dusk hills. */
function Scene({ chapter }: { chapter: 0 | 1 | 2 }) {
  if (chapter === 0)
    return (
      <svg viewBox="0 0 300 533" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <linearGradient id="s0" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#6b3420" />
            <stop offset=".55" stopColor="#3a1716" />
          </linearGradient>
        </defs>
        <rect width="300" height="533" fill="url(#s0)" />
        <circle cx="150" cy="215" r="74" fill="#e6c98d" opacity=".35" />
        <circle cx="150" cy="215" r="46" fill="#e6c98d" opacity=".35" />
        <path d="M0 300 Q80 270 150 290 T300 280 V533 H0z" fill="#2a0e0f" />
        <path d="M120 533 L146 300 h8 L180 533z" fill="#4a2118" />
        <path d="M0 340 Q150 310 300 345 V533 H0z" fill="#1c0709" opacity=".8" />
      </svg>
    );
  if (chapter === 1)
    return (
      <svg viewBox="0 0 300 533" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <linearGradient id="s1" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#3b1d26" />
            <stop offset="1" stopColor="#170709" />
          </linearGradient>
        </defs>
        <rect width="300" height="533" fill="url(#s1)" />
        <rect x="20" y="120" width="120" height="260" fill="#250b0e" />
        <rect x="160" y="80" width="120" height="300" fill="#2d0f13" />
        {[0, 1, 2, 3, 4, 5].map((r) =>
          [0, 1, 2].map((c) => (
            <rect key={`${r}${c}`} x={34 + c * 34} y={140 + r * 38} width="20" height="24" fill="#e6c98d" opacity={(r * 3 + c) % 4 === 1 ? 0.55 : 0.08} />
          ))
        )}
        {[0, 1, 2, 3, 4, 5, 6].map((r) =>
          [0, 1, 2].map((c) => (
            <rect key={`b${r}${c}`} x={174 + c * 34} y={100 + r * 38} width="20" height="24" fill="#e6c98d" opacity={(r + c * 2) % 5 === 2 ? 0.5 : 0.07} />
          ))
        )}
        <rect y="380" width="300" height="153" fill="#120506" />
      </svg>
    );
  return (
    <svg viewBox="0 0 300 533" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="s2" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4d2a1a" />
          <stop offset=".6" stopColor="#24090c" />
        </linearGradient>
      </defs>
      <rect width="300" height="533" fill="url(#s2)" />
      <circle cx="215" cy="150" r="40" fill="#e6c98d" opacity=".3" />
      <path d="M0 270 Q90 200 170 250 T300 230 V533 H0z" fill="#3a1714" />
      <path d="M0 320 Q150 270 300 320 V533 H0z" fill="#26090c" />
      <path d="M60 320 v-46 M60 284 l-14 10 M60 292 l12 -8" stroke="#140506" strokeWidth="4" strokeLinecap="round" />
      <path d="M0 380 Q150 350 300 385 V533 H0z" fill="#150406" />
    </svg>
  );
}

export function ReelCover({ reel, phone = false }: { reel: Reel; phone?: boolean }) {
  const ch = CHAPTERS[reel.chapter];
  return (
    <div className="cover" style={phone ? { paddingTop: 56 } : undefined}>
      <div className="scene">
        <Scene chapter={reel.chapter} />
      </div>
      <span className="series">
        <span>{ch.name}</span>
        <span>{ch.from}–{ch.to}</span>
      </span>
      <div style={phone ? { paddingRight: 34 } : undefined}>
        <h4>
          {reel.before} <mark>{reel.key}</mark> {reel.after}
        </h4>
        <p className="send">Send this to {reel.sendTo}.</p>
      </div>
    </div>
  );
}
