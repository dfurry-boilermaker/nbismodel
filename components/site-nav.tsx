"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

const LINKS = [
  ["O", "Overview", "/"], ["N", "News", "/news"], ["F", "Financials", "/financials"],
  ["G", "Guidance", "/guidance"], ["D", "Data centers", "/data-centers"],
  ["P", "Pricing", "/pricing"], ["M", "Models", "/models"],
  ["R", "Methodology", "/methodology"],
];

export function SiteNav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (event: KeyboardEvent) => { if (event.key === "Escape") { setOpen(false); toggle.current?.focus(); } };
    document.addEventListener("keydown", close);
    return () => document.removeEventListener("keydown", close);
  }, [open]);
  return (
    <>
      <button ref={toggle} type="button" className="menu-toggle" aria-expanded={open} aria-controls="site-navigation" onClick={() => setOpen(!open)}>
        {open ? "[−] Close" : "[+] Menu"}
      </button>
      <nav id="site-navigation" className="site-nav" data-open={open} aria-label="Main navigation">
        {LINKS.map(([, label, href]) => {
          const active = href === "/" ? pathname === href : pathname.startsWith(href);
          return (
            <Link key={href} href={href} className="nav-link" aria-current={active ? "page" : undefined} onClick={() => setOpen(false)}>
              {label}
            </Link>
          );
        })}
      </nav>
    </>
  );
}
