import Link from "next/link";

export default function NotFound() {
  return <div className="max-w-2xl space-y-5"><p className="text-sm text-muted">404</p><h1>Page not found</h1><p>The address may have changed. Continue with the overview or the source-linked research.</p><div className="flex flex-wrap gap-5 text-sm"><Link className="underline" href="/">Overview</Link><Link className="underline" href="/financials">Financials</Link><Link className="underline" href="/guidance">Guidance</Link></div></div>;
}
