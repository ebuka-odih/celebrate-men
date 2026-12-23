import Link from "next/link";
import { ResetForm } from "@/components/AuthForms";
import { Mark } from "@/components/site/Icons";

export const metadata = {
  title: "Choose a new password | Celebrate Men",
  robots: { index: false },
  referrer: "no-referrer" as const, // the link's token is in the address
};

export default async function ResetPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token = "" } = await searchParams;
  return (
    <main className="auth">
      <div className="auth-card">
        <Link className="mark" href="/"><Mark />Celebrate Men</Link>
        <h1>Choose a new password</h1>
        <p className="auth-sub">You&apos;ll be signed out everywhere, and any Claude connections will need to be made again.</p>
        {token ? <ResetForm token={token} /> : <p className="form-error">This link is incomplete. Open it again from your email.</p>}
        <p className="auth-alt"><Link href="/forgot">Ask for a new link</Link></p>
      </div>
    </main>
  );
}
