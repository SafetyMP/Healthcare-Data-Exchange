import type { Metadata } from "next";

import { AppShell, SkipToMain } from "@/components/layout/app-shell";
import { chexNav } from "@/lib/navigation";
import { IS_PUBLIC_DEMO, pageMetadata, SITE_URL, siteStructuredData } from "@/lib/site";

import { Providers } from "./providers";
import "./globals.css";

export const metadata: Metadata = {
  ...pageMetadata("/"),
  icons: { icon: [{ url: IS_PUBLIC_DEMO ? new URL("favicon.svg", SITE_URL).href : "/favicon.svg", type: "image/svg+xml" }] },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="h-full antialiased" suppressHydrationWarning>
      <head>
        {IS_PUBLIC_DEMO && <link rel="describedby" type="text/plain" href={new URL("llms.txt", SITE_URL).href} />}
      </head>
      <body className="min-h-full bg-background text-foreground">
        {IS_PUBLIC_DEMO && <script id="site-structured-data" type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(siteStructuredData()).replace(/</g, "\\u003c") }} />}
        <SkipToMain />
        <Providers>
          <AppShell productName="Healthcare Data Exchange" eyebrow="SafetyMP OSS" nav={chexNav}>
            {children}
          </AppShell>
        </Providers>
      </body>
    </html>
  );
}
