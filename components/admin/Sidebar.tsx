"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Mark } from "@/components/site/Icons";
import { logout } from "@/app/login/actions";
import { ROLE_LABEL } from "@/lib/format";

const NAV = [
  { href: "/admin", label: "Overview", d: "M3 11l7-7 7 7M5 9v8h10V9" },
  { href: "/admin/content", label: "Content calendar", d: "M3 5h14v12H3zM3 8h14M7 3v4M13 3v4" },
  { href: "/admin/subscribers", label: "Subscribers", d: "M7 9a3 3 0 100-6 3 3 0 000 6zM2 17c0-3 2-5 5-5s5 2 5 5M13 4a3 3 0 010 5M15 12c2 .5 3 2.5 3 5" },
  { href: "/admin/videos", label: "Videos", d: "M2 5h16v10H2zM8 8l5 2-5 2z" },
  { href: "/admin/letter", label: "The letter", d: "M3 5h14v10H3zM3 5l7 6 7-6" },
  { href: "/admin/store", label: "Gift store", d: "M3 8h14v9H3zM2 5h16v3H2zM10 5v12" },
  { href: "/admin/team", label: "Team", d: "M10 9a3 3 0 100-6 3 3 0 000 6zM4 17c0-3.3 2.7-6 6-6s6 2.7 6 6", owner: true },
  { href: "/admin/account", label: "My account", d: "M10 13a3 3 0 100-6 3 3 0 000 6zM10 1v3M10 16v3M1 10h3M16 10h3M3.6 3.6l2.1 2.1M14.3 14.3l2.1 2.1M3.6 16.4l2.1-2.1M14.3 5.7l2.1-2.1" },
];

export function Sidebar({ user }: { user: { name: string; role: string } }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);
  const items = NAV.filter((n) => !n.owner || user.role === "owner");

  return (
    <>
      <div className="a-top">
        <Link className="mark" href="/admin"><Mark />Celebrate Men</Link>
        <button className="round" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} onClick={() => setOpen(!open)}>
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path d={open ? "M5 5l10 10M15 5L5 15" : "M3 7h14M3 13h14"} stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
        </button>
      </div>
      <aside className={`a-side${open ? " open" : ""}`}>
        <Link className="mark" href="/admin"><Mark />Celebrate Men</Link>
        <p className="a-sub">Team dashboard</p>
        <nav aria-label="Dashboard">
          {items.map((n) => {
            const active = n.href === "/admin" ? path === "/admin" : path.startsWith(n.href);
            return (
              <Link key={n.href} href={n.href} className={active ? "on" : ""} aria-current={active ? "page" : undefined}>
                <svg viewBox="0 0 20 20" aria-hidden="true">
                  <path d={n.d} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                {n.label}
              </Link>
            );
          })}
        </nav>
        <div className="a-side-foot">
          <Link href="/" className="a-view">View website</Link>
          <div className="a-user">
            <span className="av">{user.name.slice(0, 1).toUpperCase()}</span>
            <div><b>{user.name}</b><small>{ROLE_LABEL[user.role]}</small></div>
            <form action={logout} style={{ marginLeft: "auto" }}>
              <button className="round sm" type="submit" aria-label="Sign out" title="Sign out">
                <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M8 4H4v12h4M12 6l4 4-4 4M16 10H8" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </button>
            </form>
          </div>
        </div>
      </aside>
    </>
  );
}
