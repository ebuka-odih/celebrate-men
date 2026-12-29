import Link from "next/link";
import { CONTACT_EMAIL, liveSocials } from "@/lib/content";
import { Mark } from "@/components/site/Icons";
import { CookieSettingsButton } from "@/components/site/Consent";

/** Site footer, shared by the home page and the plain pages (privacy, unsubscribe). */
export function Footer() {
  const socials = liveSocials();
  return (
    <footer className="footer">
      <div className="wrap">
        <div className="top">
          <div>
            <Link className="mark" href="/"><Mark />Celebrate Men</Link>
            <p className="about">Short, honest stories about good men, and the people who should tell them.</p>
            <p className="about">Contact: <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a></p>
          </div>
          <div>
            <h4>Explore</h4>
            <ul>
              <li><Link href="/#chapters">Life chapters</Link></li>
              <li><Link href="/#anatomy">How a Reel works</Link></li>
              <li><Link href="/#reels">Reels</Link></li>
            </ul>
          </div>
          <div>
            <h4>Store</h4>
            <ul>
              <li><Link href="/#store">Field guides</Link></li>
              <li><Link href="/shop">Gift shop</Link></li>
              <li><Link href="/#letter">The letter</Link></li>
            </ul>
          </div>
          <div>
            <h4>Follow</h4>
            <ul>
              {socials.map((s) => (
                <li key={s.name}><a href={s.url} target="_blank" rel="noopener noreferrer">{s.name}</a></li>
              ))}
              <li><Link href="/admin">Team login</Link></li>
            </ul>
          </div>
        </div>
        <div className="big" aria-hidden="true">Celebrate Men</div>
        <div className="legal">
          <span>© {new Date().getFullYear()} Celebrate Men</span>
          <span className="legal-links">
            <Link href="/privacy">Privacy &amp; cookies</Link>
            <CookieSettingsButton />
          </span>
          <span>Life lessons, not medical advice.</span>
        </div>
      </div>
    </footer>
  );
}
