import { cardClass, PageHeader, Tabs } from "@/components/admin/ui";
import { requirePage } from "@/lib/admin/access";
import { adminMessages } from "@/lib/admin/messages";
import { company } from "@/lib/company";
import { getMessages } from "@/lib/i18n/messages";
import { EXAMPLES } from "@/lib/mail/examples";
import { adminInvite, adminRecoveryUsed } from "@/lib/mail/admin-account";
import { adminNewReturn, orderShipped, returnRefunded, returnRejected, returnRequested, reviewInvite, type ReturnMailData } from "@/lib/mail/after-sale";
import { adminAlert, adminNewOrder, orderCancelled, orderConfirmation } from "@/lib/mail/messages";
import { money } from "@/lib/money";
import { siteUrl } from "@/lib/seo";

export async function generateMetadata() {
  await requirePage("bestellingen");
  return { title: adminMessages().mailPreview.title };
}

/**
 * Every mail with example orders, without sending anything (docs/MAIL.md §
 * Voorvertoning tijdens het bouwen). The HTML is shown in a sandboxed frame:
 * no script runs in it, and it cannot touch this page.
 */
export default async function MailPreviewPage({ searchParams }: PageProps<"/beheer/mail">) {
  await requirePage("bestellingen");
  const am = adminMessages();
  const m = am.mailPreview;
  const { voorbeeld } = await searchParams;
  const example = EXAMPLES.find((e) => e.id === voorbeeld) ?? EXAMPLES[0]!;
  const o = example.order;
  const abs = (p: string) => new URL(p, siteUrl).toString();
  const links = { statusUrl: abs("/bestelling/voorbeeld-sleutel"), contactUrl: abs(o.locale === "en" ? "/en/contact" : "/contact"), logoUrl: abs("/brand/png/wonzo-wordmark-1744px.png"), email: company.email, returnUrl: abs(o.locale === "en" ? "/en/return" : "/retour"), withdrawalFormUrl: abs(o.locale === "en" ? "/en/withdrawal-form" : "/herroepingsformulier") };
  const admin = abs("/beheer/bestellingen/1");
  // A return of the first line of the example, one piece, no reason given (D-09).
  const first = o.lines[0]!;
  const ret: ReturnMailData = {
    locale: o.locale, reference: o.reference, number: "R2026-00003", lines: [{ name: first.name, sku: first.sku, quantity: 1, reason: "none" }],
    max: first.unitPrice, refund: null, deductionReason: null, rejectReason: null,
  };
  const mails = [
    { id: "bevestiging", label: m.confirmation, mail: orderConfirmation(o, links, getMessages(o.locale)) },
    { id: "annulering", label: m.cancelled, mail: orderCancelled({ locale: o.locale, reference: o.reference, refund: o.total.amount > 0 ? o.total : money(1) }, links, getMessages(o.locale)) },
    {
      id: "niet-leverbaar",
      label: m.cancelledUndeliverable,
      mail: orderCancelled({ locale: o.locale, reference: o.reference, refund: o.total.amount > 0 ? o.total : money(1), why: "undeliverable" }, links, getMessages(o.locale)),
    },
    { id: "nieuw", label: m.newOrder, mail: adminNewOrder(o, admin, links.logoUrl, am) },
    { id: "let-op", label: m.alert, mail: adminAlert({ reference: o.reference, kind: "supplierFailed", detail: { error: "geweigerd (HTTP 400) Insufficient balance" }, paid: true }, admin, links.logoUrl, am) },
    {
      id: "onderweg",
      label: m.shipped,
      mail: orderShipped({ locale: o.locale, reference: o.reference, lines: o.lines, parcels: [{ carrier: "GLS", trackingNumber: "ES1234567890" }], delivery: o.delivery, invoiceNumber: "2026-00012" }, links, getMessages(o.locale)),
    },
    { id: "retour", label: m.returnRequested, mail: returnRequested(ret, links, getMessages(o.locale)) },
    { id: "retour-afgewezen", label: m.returnRejected, mail: returnRejected({ ...ret, rejectReason: "Het artikel is gebruikt en mist onderdelen." }, links, getMessages(o.locale)) },
    { id: "retour-terug", label: m.returnRefunded, mail: returnRefunded({ ...ret, refund: money(Math.max(1, ret.max.amount - 500)), deductionReason: "verpakking ontbrak" }, links, getMessages(o.locale)) },
    { id: "retour-nieuw", label: m.newReturn, mail: adminNewReturn(ret, admin, links.logoUrl, am) },
    { id: "beoordelen", label: m.reviewInvite, mail: reviewInvite({ locale: o.locale, reference: o.reference }, abs(o.locale === "en" ? "/en/review/voorbeeld-sleutel" : "/beoordelen/voorbeeld-sleutel"), links, getMessages(o.locale)) },
    { id: "beheerder-uitnodiging", label: m.adminInvite, mail: adminInvite({ name: "Sam", role: "boekhouder" }, abs("/beheer/uitnodiging/voorbeeld-sleutel"), new Date("2026-10-21T10:00:00Z"), links.logoUrl, am) },
    { id: "beheerder-herstelcode", label: m.adminRecovery, mail: adminRecoveryUsed({ name: "Sam", at: new Date("2026-10-19T08:15:00Z"), left: 9 }, abs("/beheer/account"), links.logoUrl, am) },
  ];

  return (
    <>
      <PageHeader title={m.title} intro={m.intro} />
      <Tabs reload label={m.examples} items={EXAMPLES.map((e) => ({ key: e.id, href: `/beheer/mail?voorbeeld=${e.id}`, label: e.label, current: e.id === example.id }))} />
      {mails.map((x, i) => (
        <details key={x.id} open={i === 0} className={cardClass}>
          <summary className="min-h-11 cursor-pointer break-words">
            <h2 className="inline font-display text-body font-bold">{x.label}</h2>
            <span className="block text-body-sm">
              <span className="text-muted">{m.subject}:</span> {x.mail.subject}
            </span>
          </summary>
          <div className="mt-3 flex flex-col gap-3">
            <iframe title={`${x.label} — HTML`} srcDoc={x.mail.html} sandbox="" className="h-[28rem] w-full rounded-md bg-background ring-1 ring-line sm:h-[36rem]" />
            <details>
              <summary className="min-h-11 cursor-pointer py-2.5 font-medium">{m.textVersion}</summary>
              <pre className="mt-2 rounded-md bg-background p-4 text-body-sm whitespace-pre-wrap [overflow-wrap:anywhere]">{x.mail.text}</pre>
            </details>
          </div>
        </details>
      ))}
    </>
  );
}
