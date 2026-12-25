// LOCKED (engine zone). Root layout: fonts, theme, sidebar, mobile bars.
import "@fontsource-variable/inter/opsz.css"; // wght + optical size: display cut for large titles
import "@fontsource-variable/source-serif-4";
import "@fontsource-variable/jetbrains-mono";
import "katex/dist/katex.min.css";
import "@/engine/styles/globals.css";
import type { Metadata, Viewport } from "next";
import { getModule, getNav } from "@/engine/content/loader";
import { ThemeProvider } from "@/engine/components/theme";
import { NavProvider } from "@/engine/components/nav-context";
import { Sidebar } from "@/engine/components/sidebar";
import { SidebarToggle } from "@/engine/components/sidebar-toggle";
import { Toaster } from "@/engine/components/toaster";
import { RememberPage } from "@/engine/components/continue";
import { SiteFooter } from "@/engine/components/site-footer";
import { MobileTabBar, MobileTopBar } from "@/engine/components/mobile-nav";

export function generateMetadata(): Metadata {
  const title = getModule().title;
  return { title: { default: title, template: `%s · ${title}` }, description: `${title} — study notes` };
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0f1319" },
  ],
};

/** Runs before the first paint, so a hidden sidebar never flashes. The key matches sidebar-toggle.tsx. */
const sidebarScript = (storageKey: string) =>
  `try{if(localStorage.getItem(${JSON.stringify(`${storageKey}:sidebar`)})==="hidden")document.documentElement.dataset.sidebar="hidden"}catch(e){}`;

export function RootLayout({ children }: { children: React.ReactNode }) {
  const nav = getNav();
  const { accent, lang } = getModule();
  return (
    <html
      lang={lang ?? "en"}
      suppressHydrationWarning
      style={accent ? ({ "--accent-base": accent } as React.CSSProperties) : undefined}
    >
      <body className="min-h-dvh bg-background font-sans text-foreground antialiased">
        <script dangerouslySetInnerHTML={{ __html: sidebarScript(nav.storageKey) }} />
        <a
          href="#main"
          className="sr-only z-50 rounded-md bg-accent px-4 py-2 text-accent-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
        >
          Skip to content
        </a>
        <ThemeProvider>
          <NavProvider value={nav}>
            <RememberPage />
            <SidebarToggle />
            <Sidebar />
            <div className="app-main">
              <MobileTopBar />
              <main id="main" tabIndex={-1} className="min-h-dvh outline-none">
                {children}
              </main>
              <SiteFooter />
            </div>
            <MobileTabBar />
            <Toaster />
          </NavProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
