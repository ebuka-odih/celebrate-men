import Link from "next/link";
import { ForgotForm } from "@/components/AuthForms";
import { Mark } from "@/components/site/Icons";

export const metadata = { title: "Forgot password | Celebrate Men", robots: { index: false } };

export default function ForgotPage() {
  return (
    <main className="auth">
      <div className="auth-card">
        <Link className="mark" href="/"><Mark />Celebrate Men</Link>
        <h1>Reset your password</h1>
        <p className="auth-sub">Enter your dashboard email and we&apos;ll send you a link.</p>
        <ForgotForm />
        <p className="auth-alt"><Link href="/login">Back to sign in</Link></p>
      </div>
    </main>
  );
}
