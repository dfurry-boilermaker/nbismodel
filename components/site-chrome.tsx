import Link from "next/link";
import { SiteNav } from "@/components/site-nav";

export function Disclaimer() {
  return (
    <p className="footer-disclaimer">
      Independent research, not investment advice. Data and scenario outcomes are uncertain. The authors may hold positions in securities mentioned here. Not affiliated with Nebius Group N.V. <Link href="/disclaimer" className="underline">Full disclosure</Link>.

    </p>
  );
}

export function Header() {
  return (
    <header className="site-header">
      <div className="site-width header-inner">
        <Link href="/" className="brand" aria-label="Nebius model home">
          <span className="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 20 20" fill="currentColor"><path d="M2 5h4v11H2zm6-3h4v14H8zm6 6h4v8h-4z" /></svg>
          </span>
          nbis<span>/model</span>
        </Link>
        <SiteNav />
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="site-width">
        <div className="footer-top">
          <Link href="/" className="footer-title no-underline">nbis/model</Link>
          <div className="footer-links">
            <Link href="/methodology">Methodology</Link>
            <Link href="/disclaimer">Disclosure</Link>
            <a href="https://nebius.com/financials">Investor relations</a>
            <a href="https://github.com/dfurry-boilermaker/nbismodel">Source code</a>
          </div>
        </div>
        <Disclaimer />
      </div>
    </footer>
  );
}
