import Link from "next/link";
import { profile } from "@/data/profile";

export function Nav() {
  return (
    <header className="portfolio-header">
      <div className="portfolio-shell portfolio-nav">
        <Link href="/" className="portfolio-brand">
          <span className="portfolio-monogram" aria-hidden>AK</span>
          {profile.name}
        </Link>
        <nav aria-label="Main navigation" className="portfolio-nav-links">
          <a href="/#project">Project</a>
          <a href="/#experience">Experience</a>
          <a href="/#about">About</a>
          <Link href="/blog">Writing</Link>
        </nav>
        <a className="portfolio-nav-cv" href={profile.links.resume}>
          CV <span className="nav-pdf">(PDF)</span> <span aria-hidden>↗</span>
        </a>
      </div>
    </header>
  );
}
