import Link from "next/link";
import { redirect } from "next/navigation";
import { sql } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { getCurrentUser } from "@/lib/server/auth";
import { LoginForm } from "@/components/AuthForms";
import { Mark } from "@/components/site/Icons";

export const dynamic = "force-dynamic";
export const metadata = { title: "Sign in | Celebrate Men", robots: { index: false } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ reset?: string }> }) {
  const { reset } = await searchParams;
  if (await getCurrentUser()) redirect("/admin");
  const db = await getDb();
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(schema.users);
  if (n === 0) redirect("/setup");

  return (
    <main className="auth">
      <div className="auth-card">
        <Link className="mark" href="/"><Mark />Celebrate Men</Link>
        <h1>Sign in to the dashboard</h1>
        <p className="auth-sub">For the Celebrate Men team. Ask the owner if you need an account.</p>
        {reset && <p className="form-ok" role="status">Password saved. Sign in with it now.</p>}
        <LoginForm />
        <p className="auth-alt"><Link href="/forgot">Forgot your password?</Link></p>
      </div>
    </main>
  );
}
