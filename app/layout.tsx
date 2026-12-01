import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Instrument_Serif } from "next/font/google";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { site } from "@/lib/site";
import { SITE_URL } from "@/lib/site-url";
import { DEFAULT_THEME, themeScript } from "@/lib/theme";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// The accent voice: one italic phrase in a display heading, never body or UI.
const instrumentSerif = Instrument_Serif({
  variable: "--font-instrument-serif",
  subsets: ["latin"],
  weight: "400",
  style: "italic",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${site.name}: original animated icons for React`,
    template: `%s · ${site.name}`,
  },
  description: site.description,
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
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
