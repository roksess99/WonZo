// /llms.txt: a short map of the shop for language models (llmstxt.org, a
// community proposal). Google says it does not use it; other AI systems may
// (GEO-analyse 2026-11-21). Built from the same company details, shipping
// rule, return window and texts as the site, so it never says something the
// pages do not.

import { guidePath, guides } from "@/lib/guides";
import { assortment } from "@/lib/catalog/assortment";
import { company } from "@/lib/company";
import { companyDefinition, companyFacts } from "@/lib/company-facts";
import { locales, type Locale } from "@/lib/i18n/config";
import { t, type Messages } from "@/lib/i18n/messages";
import { localizePath } from "@/lib/i18n/paths";

export function llmsText(base: URL, messages: Record<Locale, Messages>): string {
  const abs = (l: Locale, path: string) => new URL(localizePath(l, path), base).toString();
  const nl = messages.nl;
  const lines = [`# ${nl.meta.siteName}`, "", `> ${nl.meta.description}`, "", companyDefinition("nl"), ""];
  for (const l of locales) {
    const m = messages[l];
    const f = m.footer;
    const h = m.howItWorks;
    const facts = companyFacts(l);
    lines.push(`## ${m.llms.pages}`, "");
    lines.push(`- [${m.meta.siteName}](${abs(l, "/")}): ${m.meta.description}`);
    for (const [label, path] of [
      [f.howItWorks, "/zo-werkt-wonzo"],
      [f.returns, "/retour"],
      [f.reviews, "/beoordelingen"],
      [f.contact, "/contact"],
      [f.terms, "/algemene-voorwaarden"],
      [f.privacy, "/privacy"],
    ] as const) {
      lines.push(`- [${label}](${abs(l, path)})`);
    }
    // The questions customers ask, with the answers the page itself gives (same strings, same facts).
    lines.push("", `## ${m.llms.questions}`, "");
    lines.push(`- [${h.deliveryTitle}](${abs(l, "/zo-werkt-wonzo")}): ${h.deliveryText}`);
    lines.push(`- [${h.shippingTitle}](${abs(l, "/zo-werkt-wonzo")}): ${t(h.shippingText, facts)}`);
    lines.push(`- [${h.returnsTitle}](${abs(l, "/retour")}): ${t(h.returnsText, facts)}`);
    lines.push("", `## ${m.llms.guides}`, "");
    for (const g of guides) lines.push(`- [${m.guides[g.key].title}](${abs(l, guidePath(g, l))}): ${m.guides[g.key].metaDescription}`);
    lines.push("", `## ${m.llms.categories}`, "");
    for (const c of assortment) {
      lines.push(`- [${m.categories[c.key as keyof Messages["categories"]].name}](${abs(l, `/${c.slug[l]}`)})`);
      for (const s of c.subcategories) {
        lines.push(`  - [${m.subcategories[s.key as keyof Messages["subcategories"]]}](${abs(l, `/${c.slug[l]}/${s.slug[l]}`)})`);
      }
    }
    lines.push("");
  }
  lines.push(`${company.tradeName} · ${company.email} · ${new URL("/sitemap.xml", base).toString()}`, "");
  return lines.join("\n");
}
