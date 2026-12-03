import { Badge } from "@/components/ui/badge";
import { SourceA } from "@/components/metric-value";
import { guidance } from "@/lib/load";
import { scoreGuidance, STATUS_TONE, groupGuidance, guidanceStatusLabel, latestRevision } from "@/lib/guidance";
import type { GuidanceItem } from "@/lib/types";

export const metadata = {
  alternates: { canonical: "/guidance" }, title: "Guidance — Nebius model" };

function GuidanceEntry({ item }: { item: GuidanceItem }) {
  const score = scoreGuidance(item, guidance.asOf);
  const latest = latestRevision(item);
  const prior = item.revisions.slice(0, -1);
  return <li id={item.id} className="scroll-mt-24 space-y-3 border border-line bg-panel p-4">
    <div className="flex flex-wrap items-center gap-3"><h3 className="text-lg">{item.title}</h3><Badge tone={STATUS_TONE[score.status]}>{guidanceStatusLabel(score.status)}</Badge></div>
    <p className="text-base"><SourceA source={latest.source} sources={guidance.sources}>{latest.label}</SourceA><span className="ml-2 inline-block whitespace-nowrap text-sm text-muted">Updated {latest.date}</span></p>
    {latest.note && <p className="text-sm leading-6 text-muted">{latest.note}</p>}
    {score.status !== "open" && score.status !== "superseded" && score.basis !== latest.note && score.basis !== item.actual?.note && <p className="text-sm text-muted">{score.basis}</p>}
    {item.actual?.value != null && <p className="text-sm">Reported: <SourceA source={item.actual.source} sources={guidance.sources}>{item.actual.approximate ? "≈ " : ""}{item.actual.value.toLocaleString("en-US")} {item.unit}</SourceA><span className="text-muted"> · {item.actual.asOf}. {item.actual.note}</span></p>}
    {item.actual && item.actual.value == null && item.actual.note && <p className="text-sm text-muted">Actual: <SourceA source={item.actual.source} sources={guidance.sources}>{item.actual.note}</SourceA></p>}
    {prior.length > 0 && <details className="text-sm"><summary>Earlier revisions ({prior.length})</summary><ol className="mt-3 space-y-3 border-l border-line pl-3">{prior.map((revision, index) => <li key={`${revision.date}-${index}`}><time className="text-muted" dateTime={revision.date}>{revision.date}</time>{" · "}<SourceA source={revision.source} sources={guidance.sources}>{revision.label}</SourceA>{revision.note && <p className="mt-1 text-muted">{revision.note}</p>}</li>)}</ol></details>}
  </li>;
}

const revisionPriority = (item: GuidanceItem) => ({ timing: 0, cut: 1, replaced: 2, raised: 3, reaffirmed: 4, initial: 5 })[latestRevision(item).change];
const priorityOrder = (items: GuidanceItem[]) => [...items].sort((a, b) => revisionPriority(a) - revisionPriority(b) || latestRevision(b).date.localeCompare(latestRevision(a).date));

export default function GuidancePage() {
  const groups = groupGuidance(guidance.items, guidance.asOf);
  const historical = groups.filter(group => group.year !== null && group.year < Number(guidance.asOf.slice(0, 4)));
  return <div className="min-w-0 space-y-8">
    <header><div className="eyebrow">Company commitments</div><h1>Guidance tracker</h1><p className="mt-3 text-muted">Latest company targets and disclosed actuals, assessed as of {guidance.asOf}. Interim results are not scored against a full-year target. <a className="underline" href="/methodology#guidance">Scoring rules</a>.</p></header>
    {groups.filter(group => !historical.includes(group)).map(group => <section key={group.year ?? "ongoing"} className="space-y-4"><h2 className="text-2xl">{group.title}</h2><ul className="space-y-4">{priorityOrder(group.items).map(item => <GuidanceEntry key={item.id} item={item}/>)}</ul></section>)}
    {historical.length > 0 && <details className="border border-line p-4"><summary className="text-xl">Completed years</summary><div className="mt-5 space-y-6">{historical.map(group => <section key={group.year} className="space-y-4"><h2 className="text-2xl">{group.title}</h2><ul className="space-y-4">{priorityOrder(group.items).map(item => <GuidanceEntry key={item.id} item={item}/>)}</ul></section>)}</div></details>}
  </div>;
}
