import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Footer, Header } from "@/components/site-chrome";
import "./globals.css";

export const metadata: Metadata = {
  title: "Nebius model — NBIS guidance and reported results",
  description:
    "A public, sourced model of Nebius Group (NASDAQ: NBIS): reported financials, guidance versus actuals, data centers, and public prices.",
  robots: process.env.VERCEL_ENV === "preview" ? { index: false, follow: false } : undefined,
  metadataBase: new URL("https://nbismodel.com"),
  openGraph: {
    type: "website",
    siteName: "Nebius model",
    title: "Nebius model — NBIS scenarios",
    description: "A public model of Nebius Group: reported figures, guidance and scenario arithmetic. Not investment advice. Data may be wrong. Not affiliated with Nebius.",
  },
  twitter: {
    card: "summary",
    title: "Nebius model — NBIS scenarios",
    description: "Reported financials, guidance and scenario arithmetic. Not investment advice. Data may be wrong. Not affiliated with Nebius.",
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a href="#main-content" className="skip-link">Skip to content</a>
        <Header />
        <main id="main-content" className="site-width app-main">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
