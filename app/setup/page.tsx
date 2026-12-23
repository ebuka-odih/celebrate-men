import Link from "next/link";
import { redirect } from "next/navigation";
import { sql } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { SetupForm } from "@/components/AuthForms";
import { Mark } from "@/components/site/Icons";

export const dynamic = "force-dynamic";
export const metadata = { title: "Set up | Celebrate Men", robots: { index: false } };

export default async function SetupPage() {
  const db = await getDb();
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(schema.users);
  if (n > 0) redirect("/login");
  const prodWithoutToken = process.env.NODE_ENV === "production" && !process.env.SETUP_TOKEN;

  return (
    <main className="auth">
      <div className="auth-card">
        <Link className="mark" href="/"><Mark />Celebrate Men</Link>
        <h1>Create the owner account</h1>
        <p className="auth-sub">
          This runs once. The owner can then add the rest of the team from the dashboard.
        </p>
        {prodWithoutToken ? (
          <p className="form-error">
            Setup is locked. Add a SETUP_TOKEN environment variable to the project, redeploy, then come back to this page.
          </p>
        ) : (
          <SetupForm needsToken={!!process.env.SETUP_TOKEN} />
        )}
      </div>
    </main>
  );
}
