import type { Metadata } from "next";
import Link from "next/link";
import { Sidebar } from "@/components/admin/Sidebar";
import { requireUser } from "@/lib/server/auth";
import "./admin.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Dashboard | Celebrate Men",
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return (
    <div className="admin">
      <Sidebar user={{ name: user.name, role: user.role }} />
      <div className="a-main">
        {user.mustChangePassword && (
          <div className="a-banner">
            You&apos;re using a temporary password. <Link href="/admin/account">Choose your own password</Link> to keep your account safe.
          </div>
        )}
        {children}
      </div>
    </div>
  );
}
