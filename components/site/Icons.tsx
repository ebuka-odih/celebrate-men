export function Mark() {
  return (
    <svg viewBox="0 0 28 28" aria-hidden="true">
      <circle cx="14" cy="14" r="13" fill="none" stroke="#c9a35b" strokeWidth="1.4" />
      <path d="M5 16h18" stroke="#c9a35b" strokeWidth="1.4" />
      <path d="M8 16v-4M11 16v-2M14 16v-6M17 16v-2M20 16v-4" stroke="#f3eadc" strokeWidth="1.4" />
    </svg>
  );
}

export function Arrow({ dir = "right" }: { dir?: "left" | "right" }) {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true" style={{ rotate: dir === "left" ? "180deg" : undefined }}>
      <path d="M3 10h13M11 5l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Plus({ minus = false }: { minus?: boolean }) {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true">
      <path d={minus ? "M4 10h12" : "M4 10h12M10 4v12"} stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function ProductIcon({ kind }: { kind: "book" | "gift" | "date" }) {
  if (kind === "book")
    return (
      <svg viewBox="0 0 72 72" aria-hidden="true">
        <rect x="14" y="10" width="40" height="52" rx="3" fill="#3a1519" stroke="#c9a35b" strokeWidth="1.5" />
        <rect x="18" y="10" width="36" height="52" rx="2" fill="#4a1a1f" />
        <path d="M26 24h20M26 30h20M26 36h14" stroke="#e6c98d" strokeWidth="1.5" />
        <path d="M44 10v14l4-3 4 3V10" fill="#c9a35b" />
      </svg>
    );
  if (kind === "gift")
    return (
      <svg viewBox="0 0 72 72" aria-hidden="true">
        <rect x="12" y="28" width="48" height="32" rx="3" fill="#4a1a1f" stroke="#c9a35b" strokeWidth="1.5" />
        <rect x="10" y="20" width="52" height="10" rx="2" fill="#c9a35b" />
        <path d="M36 20v40" stroke="#e6c98d" strokeWidth="3" />
        <path d="M36 20c-6-10-16-8-12-2 2 3 8 2 12 2 4 0 10 1 12-2 4-6-6-8-12 2z" fill="none" stroke="#e6c98d" strokeWidth="1.8" />
      </svg>
    );
  return (
    <svg viewBox="0 0 72 72" aria-hidden="true">
      <rect x="12" y="16" width="48" height="44" rx="3" fill="#4a1a1f" stroke="#c9a35b" strokeWidth="1.5" />
      <rect x="12" y="16" width="48" height="11" fill="#c9a35b" />
      <path d="M24 11v10M48 11v10" stroke="#e6c98d" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="44" cy="44" r="6" fill="#e6c98d" />
    </svg>
  );
}
