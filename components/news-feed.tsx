import Link from "next/link";
import data from "@/data/news.json";

const items = [...data.items].sort((a, b) => b.date.localeCompare(a.date));
const formatDate = (date: string) => new Intl.DateTimeFormat("en-US", { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" }).format(new Date(date + "T00:00:00Z"));

export function NewsFeed({ compact = false }: { compact?: boolean }) {
  const visible = compact ? items.slice(0, 3) : items;
  return <section aria-labelledby="market-news-title" className="min-w-0 space-y-4">
    {compact ? <div className="flex flex-wrap items-baseline justify-between gap-3"><h2 id="market-news-title" className="text-2xl">Recent developments</h2><Link href="/news" className="text-sm underline">All research updates</Link></div> : <><h2 className="sr-only">Research developments</h2><p id="market-news-title" className="text-sm text-muted">Reviewed {formatDate(data.asOf)} · curated, not a live feed. Implications are independent analysis.</p></>}
    <div className={compact ? "grid min-w-0 gap-3 lg:grid-cols-3" : "space-y-4"}>{visible.map(item => <article id={compact ? undefined : item.id} key={item.id} className="min-w-0 space-y-3 border border-line bg-panel p-4 sm:p-5">
      <p className="text-sm text-muted"><time dateTime={item.date}>{item.dateLabel ?? formatDate(item.date)}</time>{!compact && ` · ${item.status}`}</p>
      <h3 className="text-xl leading-snug">{compact ? <Link href={`/news#${item.id}`} className="underline">{item.title}</Link> : item.title}</h3>
      {compact && <p className="text-sm leading-6 text-muted">{item.summary.split(/(?<=[.!?])\s+(?=[A-Z])/)[0]}</p>}
      {!compact && <>
        <p className="text-sm leading-6 text-muted">{item.summary}</p>
        <p className="text-sm leading-6"><strong>Implication: </strong>{item.why}</p>
        <p className="text-sm leading-6 text-muted"><strong className="text-foreground">Watch: </strong>{item.watch}</p>
        <div className="flex flex-wrap gap-x-5 gap-y-2 border-t border-line pt-3">{item.sources.map(source => <a key={source.url} href={source.url} target="_blank" rel="noopener noreferrer" className="break-words text-sm underline text-cyan">{source.label}</a>)}</div>
      </>}
    </article>)}</div>
  </section>;
}
