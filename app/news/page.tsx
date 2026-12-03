import type { Metadata } from "next";
import { NewsFeed } from "@/components/news-feed";

export const metadata: Metadata = {
  alternates: { canonical: "/news" },
  title: "News & market intelligence | Nebius Model",
  description: "Source-linked Nebius news, customer commentary, product developments and investment implications."
};

export default function NewsPage() {
  return (
    <div className="min-w-0 space-y-8">
      <header>
        <div className="eyebrow">/ NBIS · Research desk</div>
        <h1>Research updates</h1>
        <p className="mt-4 text-muted">Company developments that affect delivery, financing and customer demand. Each entry separates evidence from interpretation and identifies the next test.</p>
      </header>
      <NewsFeed />
    </div>
  );
}
