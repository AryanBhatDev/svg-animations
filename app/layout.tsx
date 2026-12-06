import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Instrument_Serif } from "next/font/google";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { OPEN_GRAPH_BASE, SITE_KEYWORDS, THEME_COLORS } from "@/lib/seo";
import { site } from "@/lib/site";
import { SITE_URL } from "@/lib/site-url";
import { DEFAULT_THEME, themeScript } from "@/lib/theme";
import "./globals.css";

// Every face is `display: "optional"` (site rule 17): preloaded, it is used
// when it lands by the first paint (a warm cache, any decent connection);
// otherwise the metric-matched fallback stays for that page view. A late swap
// rewrapped the docs' paragraphs by a line on Slow 4G (CLS ~0.1): the
// fallbacks are close, but long paragraphs and balanced headlines still flip.
const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "optional",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "optional",
});

// The display voice (font-display): display and title headlines in roman, one
// italic phrase at most. Never body or UI. Tokens: app/tokens.css.
const instrumentSerif = Instrument_Serif({
  variable: "--font-instrument-serif",
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  display: "optional",
});

const defaultTitle = `${site.name}: original animated icons for React`;

// The site's defaults. Pages set their own title, description and canonical
// through pageMetadata (lib/seo), which repeats the Open Graph and Twitter
// basics since a page's object replaces these. Icons, the manifest and Open
// Graph images come from the file conventions in app/.
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: defaultTitle, template: `%s · ${site.name}` },
  description: site.description,
  keywords: SITE_KEYWORDS,
  applicationName: site.name,
  authors: [{ name: site.name, url: site.url }],
  creator: site.name,
  publisher: site.name,
  category: "technology",
  alternates: { canonical: "/" },
  openGraph: { ...OPEN_GRAPH_BASE, title: defaultTitle, description: site.description, url: "/" },
  twitter: { card: "summary_large_image", title: defaultTitle, description: site.description },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large" } },
  formatDetection: { telephone: false, email: false, address: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: THEME_COLORS.dark },
    { media: "(prefers-color-scheme: light)", color: THEME_COLORS.light },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-theme={DEFAULT_THEME}
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} ${instrumentSerif.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        {/* Marks that script runs, so the landing hero enters on load (app/landing.css), once: the mark is gone before any client-side return to /. */}
        <script dangerouslySetInnerHTML={{ __html: "var d=document.documentElement,o=function(){d.classList.remove('m-enter');removeEventListener('animationend',e,true)},e=function(v){v.target.classList&&v.target.classList.contains('hero-specs')&&o()};d.classList.add('m-enter');addEventListener('animationend',e,true);setTimeout(o,6000)" }} />
      </head>
      <body className="flex min-h-full flex-col overflow-x-clip bg-bg font-sans text-ink">
        <SiteHeader />
        <main id="main" tabIndex={-1} className="flex flex-1 flex-col outline-none">
          {children}
        </main>
        <SiteFooter />
      </body>
    </html>
  );
}
