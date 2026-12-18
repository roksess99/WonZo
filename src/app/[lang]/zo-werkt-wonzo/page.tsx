import { notFound } from "next/navigation";
import { CartIcon, CheckIcon, InfoIcon, ReturnIcon, ShieldIcon, TruckIcon } from "@/components/icons";
import { Container } from "@/components/ui";
import { checkoutAvailable } from "@/lib/checkout";
import { SHIPS_FROM } from "@/lib/catalog/delivery";
import { isLocale } from "@/lib/i18n/config";
import { getMessages, t } from "@/lib/i18n/messages";
import { companyDefinition, companyFacts, FACTS_UPDATED } from "@/lib/company-facts";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: PageProps<"/[lang]/zo-werkt-wonzo">) {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const m = getMessages(lang);
  return pageMetadata(lang, { nl: "/zo-werkt-wonzo", en: "/en/how-wonzo-works" }, m.howItWorks.title, m.howItWorks.metaDescription);
}

/**
 * Where products come from and how long they take — trust, and ACM (docs/ONDERZOEK.md § 1.1). The only page
 * that names the country of shipping (owner 2026-11-16, D-13): ACM asks for it "clear and easy to find" on the
 * website, and this page is linked from every page's footer. Each block answers one question on its own, with
 * the shop's own numbers (shipping rule, KvK), so it can be quoted as is (GEO-analyse 2026-11-21).
 */
export default async function HowItWorks({ params }: PageProps<"/[lang]/zo-werkt-wonzo">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const m = getMessages(lang);
  const h = m.howItWorks;
  const country = (m.countries as Record<string, string>)[SHIPS_FROM] ?? SHIPS_FROM;
  const facts = companyFacts(lang);
  const updated = FACTS_UPDATED.toLocaleDateString(lang === "nl" ? "nl-NL" : "en-GB", { dateStyle: "long", timeZone: "UTC" });
  const blocks: { Icon: typeof InfoIcon; title: string; text: string; note?: string }[] = [
    { Icon: InfoIcon, title: h.aboutTitle, text: companyDefinition(lang), note: t(h.updated, { date: updated }) },
    { Icon: ShieldIcon, title: h.sourceTitle, text: t(h.sourceText, { country }) },
    { Icon: TruckIcon, title: h.deliveryTitle, text: h.deliveryText },
    { Icon: CartIcon, title: h.shippingTitle, text: t(h.shippingText, facts) },
    { Icon: CheckIcon, title: h.stockTitle, text: h.stockText },
    // Only while checking out is on: no word about paying before the shop takes orders.
    ...(checkoutAvailable() ? [{ Icon: CartIcon, title: h.payTitle, text: h.payText }] : []),
    { Icon: ReturnIcon, title: h.returnsTitle, text: t(h.returnsText, facts) },
  ];
  return (
    <Container className="flex max-w-3xl flex-col gap-8 py-10">
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-h1 font-bold">{h.title}</h1>
        <p className="text-muted">{h.intro}</p>
      </div>
      {blocks.map(({ Icon, title, text, note }) => (
        <section key={title} className="flex gap-4">
          <Icon className="mt-1 size-6 shrink-0 text-petrol" />
          <div className="flex flex-col gap-2">
            <h2 className="font-display text-h2">{title}</h2>
            <p className="max-w-prose">{text}</p>
            {note ? <p className="text-body-sm text-muted">{note}</p> : null}
          </div>
        </section>
      ))}
    </Container>
  );
}
