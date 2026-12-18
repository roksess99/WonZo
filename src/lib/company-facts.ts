// The facts about the shop that more than one text states: who sells, where,
// what shipping costs, how long the cooling-off period is. One source, so the
// structured data, /llms.txt, /zo-werkt-wonzo and the meta descriptions can
// never quote different amounts (WZ-2 S-06). Pure: no I/O, no React.

import { company } from "@/lib/company";
import type { Locale } from "@/lib/i18n/config";
import { getMessages, t } from "@/lib/i18n/messages";
import { formatMoney, formatMoneyShort } from "@/lib/money";
import { shippingPolicy } from "@/lib/pricing/shipping";
import { WITHDRAWAL_DAYS } from "@/lib/returns/amount";

/**
 * The date the shared facts and the definition were last checked, shown on
 * /zo-werkt-wonzo ("Bijgewerkt op"). One constant, like LEGAL_UPDATED: a date
 * written by hand per page would drift.
 */
export const FACTS_UPDATED = new Date("2026-12-18T12:00:00Z");

/** "Thaliastraat 267, 6846 XX Arnhem" → its parts; null when the address has another shape (then it is left out, not guessed). */
export function postalAddress(address: string | null): { streetAddress: string; postalCode: string; addressLocality: string } | null {
  const m = /^(.+?),\s*(\d{4}\s?[A-Z]{2})\s+(.+)$/.exec(address?.trim() ?? "");
  return m ? { streetAddress: m[1]!, postalCode: m[2]!, addressLocality: m[3]! } : null;
}

/** The legal form, in words of the language of the page (owner 2026-12-12: "eenmanszaak" may be named; D-10). */
const LEGAL_FORM: Record<Locale, string> = { nl: "eenmanszaak", en: "sole proprietorship" };

/** The facts every language states the same way; the legal form is the one word that differs. */
export function companyFacts(locale: Locale = "nl"): Record<string, string | number> {
  return {
    legalName: company.legalName,
    legalForm: LEGAL_FORM[locale],
    kvk: company.kvk,
    city: postalAddress(company.address)?.addressLocality ?? "",
    // The fee keeps its cents ("€ 5,95") and the threshold drops them when round ("€ 50"), as the shop writes both elsewhere.
    fee: formatMoney(shippingPolicy.fee),
    freeFrom: formatMoneyShort(shippingPolicy.freeFrom),
    days: WITHDRAWAL_DAYS,
  };
}

/**
 * "What is WonZo?" as a standalone definition (two to three sentences that
 * hold outside the page). The page, /llms.txt and the Organization markup
 * all print this one string, so they cannot differ.
 */
export function companyDefinition(locale: Locale): string {
  return t(getMessages(locale).howItWorks.aboutText, companyFacts(locale));
}
