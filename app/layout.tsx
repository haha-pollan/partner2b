import type { Metadata } from "next";
import "./globals.css";
import { JsonLd, ORG, SITE } from "@/components/JsonLd";
import { PostHog } from "@/components/PostHog";

export const metadata: Metadata = {
  metadataBase: new URL("https://partner2b.com"),
  title: "Partner2B: partner marketing for B2B tech companies",
  description: "Partner2B helps B2B tech companies build and run partner programs. We recruit, enable and market your partners. Includes a free directory of B2B partner programs.",
  openGraph: { type: "website", siteName: "Partner2B", locale: "en_US" },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <script async src="https://www.googletagmanager.com/gtm.js?id=G-RDS15V5V0M"></script>
        <script dangerouslySetInnerHTML={{ __html: "window.dataLayer = window.dataLayer || [];\nfunction gtag(){dataLayer.push(arguments);}\ngtag('js', new Date());" }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          href="https://fonts.googleapis.com/css2?family=Archivo:wght@500;600;700;800&family=Zen+Dots&family=Michroma&family=IBM+Plex+Sans:wght@400;500&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <JsonLd data={{ "@context": "https://schema.org", "@graph": [ORG, { "@type": "WebSite", "@id": `${SITE}/#website`, url: SITE, name: "Partner2B", publisher: { "@id": `${SITE}/#organization` } }] }} />
        <PostHog />
        <div className="ground">{children}</div>
      </body>
    </html>
  );
}
