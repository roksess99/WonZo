import type { Metadata } from "next";
import { Bricolage_Grotesque, DM_Sans } from "next/font/google";
import { AdminNav } from "@/components/admin/AdminNav";
import { Outcomes } from "@/components/admin/outcome";
import { navGroups } from "@/components/admin/nav";
import { buttonClass } from "@/components/admin/ui";
import { currentAdmin } from "@/lib/admin/access";
import { adminMessages } from "@/lib/admin/messages";
import { logoutAction } from "./inloggen/actions";
import "../globals.css";

const display = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-bricolage", display: "swap" });
const sans = DM_Sans({ subsets: ["latin"], variable: "--font-dm-sans", display: "swap" });

const m = adminMessages();

// Never in an index, never from a cache, never in a referrer (D-07).
// The default title is the plain "not found" one: a stranger learns nothing from the tab.
export const metadata: Metadata = {
  title: { default: m.notFound.title, template: m.meta.titleTemplate },
  robots: { index: false, follow: false, nocache: true },
  referrer: "same-origin",
};

/**
 * The admin panel's own root layout: outside the shop's language routes,
 * Dutch only, light only (D-07, D-33). It shows the chrome only to an admin
 * — to anyone else /beheer is a plain "not found" — but it protects nothing:
 * every page and action checks for itself (src/lib/admin/access.ts).
 */
export default async function AdminLayout({ children }: LayoutProps<"/beheer">) {
  const admin = await currentAdmin();
  return (
    <html lang="nl" className={`${display.variable} ${sans.variable}`}>
      <body className="flex min-h-dvh flex-col bg-background text-body text-foreground antialiased">
        {admin ? (
          <>
            <a href="#inhoud" className="sr-only focus:not-sr-only focus:bg-surface focus:px-4 focus:py-3 focus:font-bold focus:underline">
              {m.nav.skip}
            </a>
            {admin.id === "dev" ? <p className="bg-warning-soft px-4 py-1 text-center text-body-sm text-warning">{m.nav.localOnly}</p> : null}
            <div className="flex flex-1 flex-col lg:flex-row">
              <AdminNav
                groups={navGroups(admin.role)}
                m={m.nav}
                logout={
                  admin.id !== "dev" ? (
                    <form action={logoutAction} className="py-2">
                      <button type="submit" className={buttonClass("secondary")}>
                        {m.nav.logout}
                      </button>
                    </form>
                  ) : null
                }
              />
              <main id="inhoud" tabIndex={-1} className="mx-auto flex w-full max-w-5xl min-w-0 flex-1 flex-col gap-6 px-4 py-6 sm:px-6 lg:py-8">
                <Outcomes closeLabel={m.nav.close}>{children}</Outcomes>
              </main>
            </div>
          </>
        ) : (
          // No menu and nothing that hints at a panel.
          <main id="inhoud" className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6">
            {children}
          </main>
        )}
      </body>
    </html>
  );
}
