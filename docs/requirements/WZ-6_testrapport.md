# WZ-6 testrapport

## Baseline

GEMETEN 2026-12-18, branch `feature/wz-6-postcode-aanvullen` (vertakt van `2b8b546`), Windows 11, nog geen codewijziging. Werkboom: alleen `docs/DECISIONS.md` gewijzigd, `AGENTS.md` en het WZ-6-plan ongevolgd.

| Check | Resultaat |
|---|---|
| `pnpm lint` | geslaagd, 0 meldingen |
| `pnpm typecheck` | geslaagd |
| `pnpm test` (vitest) | 37 bestanden, 492 tests, alle geslaagd (5,4 s) |
| `pnpm test:e2e` (Playwright, bouwt zelf met `next build --webpack`, `CHECKOUT_ENABLED=false`) | 163 geslaagd, 3 overgeslagen, 0 mislukt (1,8 min). Axe op home, categorie, zoeken, afrekenen, product en winkelwagen: 0 overtredingen |
| `node scripts/check-messages.mjs` | geslaagd, 645 sleutels in nl en en |
| `node scripts/validate-template.mjs` | geslaagd, 0 kapotte verwijzingen, 0 beslissingsproblemen |
| `pnpm audit` | geen bekende kwetsbaarheden |
| `pnpm test:db`, `pnpm build` | niet gedraaid (opdracht) |

Bestaande fouten: geen. De 3 overgeslagen e2e-tests zijn niet nagegaan.

## Testsoorten in deze omgeving

- Unit: draait zonder database. `vitest.config.ts` sluit `tests/integration/**` en `tests/e2e/**` uit.
- Integratie: `vitest.integration.config.ts`, alleen via `pnpm test:db` met de testdatabase uit de omgevingsbestanden. Niet gedraaid (database, vraagt een "ja" van de gebruiker). Alle `tests/integration/*.test.ts` hangen aan de database (`global-setup.ts`). `fake-bigbuy.ts` en `fake-mollie.ts` zijn fakes van leveranciers, maar FakeBigBuy leest de bevroren prijzen uit de testdatabase; ze draaien dus niet zonder database.
- E2E: draait lokaal (productiebouw op poort 3100 en 3101, geen database, afrekenen uit).

Gevolg voor WZ-6: de route `POST /api/address` gebruikt `allowHit` (`src/lib/db/rate-limit`, database). Een routetest met een stub van de dienst valt dan onder `pnpm test:db`, en draait niet in de gewone `pnpm test`. Voorstel: pure onderdelen (parser, cache, toestandsmachine, client met geïnjecteerde fetch) en de route met een gestubde `allowHit` in `tests/unit/`, zodat ze zonder database draaien.

## Baseline per acceptatiecriterium (huidige toestand, uit code)

- AC1 Aanvullen: niet aanwezig. `CustomerFields.tsx` heeft geen opzoeklogica. Veldvolgorde `FIELD_ORDER`: email, phone, firstName, lastName, postcode, houseNumber, street, city. Autocomplete: postal-code, houseNumber `off`, street `address-line1`, city `address-level2`.
- AC2 Via eigen server: `src/app/api/` bevat admin, cart, catalog, checkout, cron, health, orders, payments, returns, reviews, stats. Geen `/api/address`, geen `src/lib/address`, en in `src/` en `tests/` geen verwijzing ernaar. CSP (`src/lib/csp.ts`): `connect-src 'self'`, `form-action 'self'` plus Mollie.
- AC3 Nooit blokkeren: velden zijn nu altijd handmatig. `validate()` gebruikt `parseCustomer({...values, country:"NL"})`, dezelfde functie als de server.
- AC4 Niet overschrijven: n.v.t., geen aanvulling.
- AC5 Meerdere resultaten: n.v.t.
- AC6 Alleen Nederland: `parseCustomer` weigert een land anders dan NL (unit-test in `tests/unit/orders.test.ts`, "refuses an address outside the Netherlands").
- AC7 Toegankelijk: geen `role="status"` bij het huisnummer. Per veld wel hint en fout via `aria-describedby`. Axe op de afrekenpagina: 0 overtredingen (met afrekenen uit).
- AC8 Misbruik en limiet: `allowHit` bestaat en staat in cart, checkout en orders (sleutel bv. `checkout:${visitorKey}`). Voor adres: niets.
- AC9 Privacy: `docs/PRIVACY.md` heeft geen regel voor een adresopzoekdienst. De flowtabel noemt browser, database, Mollie, BigBuy, mail, error tracking en eigen statistieken. De tabel § Ontvangers noemt BigBuy, Mollie, Hostinger en IndexNow. § "Derden in de browser" zegt alleen "opzoekdiensten (adres) server-side", met een lege uitzonderingstabel. De openbare privacyverklaring is niet nagelezen.

## Dekking van het afrekenformulier nu

- Unit: `tests/unit/orders.test.ts`, blok "customer details at the edge" (parseCustomer: geldig adres genormaliseerd, foute velden benoemd, buitenland, stuurtekens, te lang). Geen test op `CustomerFields`, `validate` of `CheckoutView`; er is geen jsdom of Testing Library.
- Integratie (alleen met database): klantgegevens als invoer in orders, payments, invoices, mail, panel, pricing, admin en codes.
- E2E: afrekenen staat uit; alleen axe en reflow van de afrekenpagina.

## Voorbehouden

- Dit is de baseline vóór de wijziging; na-meting en verschil volgen.
- `pnpm test:db` is niet gedraaid. De handmatige controle met echte aanvragen naar gratis-postcodedata.nl heeft de gebruiker in het plan goedgekeurd.
- De 3 overgeslagen e2e-tests zijn niet onderzocht.

## Na-meting

GEMETEN 2026-12-18, branch `feature/wz-6-postcode-aanvullen`, ongecommit, Windows 11. E2E bouwt zelf (`next build --webpack`, poort 3100/3101); geen `pnpm build`, geen omgevingsbestand gelezen, geen verzoeken naar wonzo.nl, de database of gratis-postcodedata.nl door de tester.

| Check | Baseline | Na |
|---|---|---|
| `pnpm lint` | 0 meldingen | 0 meldingen |
| `pnpm typecheck` | geslaagd | geslaagd |
| `pnpm test` | 37 bestanden, 492 tests | 40 bestanden, 548 tests (+56), alle geslaagd |
| `pnpm test:e2e` | 163 geslaagd, 3 overgeslagen | 163 geslaagd, 3 overgeslagen, 0 mislukt (1,7 min) |
| `check-messages` | 645 sleutels | 650 sleutels in nl en en (+5) |
| `validate-template` | 0 problemen | 0 problemen |
| `pnpm audit` | schoon | schoon |

Geen nieuwe e2e-test voor het aanvullen: afrekenen staat in de e2e uit.

## Acceptatiecriteria: voor naar na

Unit-bewijs in `tests/unit/address-lib.test.ts` (L), `address-route.test.ts` (R) en `legal-dates.test.ts`. M is een meting van de lead (GEMETEN 2026-12-18, door de lead).

- AC1 Aanvullen: gehaald. M: 1071XX/1 geeft Museumstraat, Amsterdam; in de browser vult blur straat en plaats, melding `role="status"`. L: "takes street and city from one Dutch result".
- AC2 Via eigen server: gehaald. R: "only answers POST", "sends the service nothing about the customer", Origin-controle (403); L: "asks the fixed host", "does not follow a redirect". De browser praat alleen met `/api/address` (CSP `connect-src 'self'` ongewijzigd).
- AC3 Nooit blokkeren: gehaald voor 404 (M: "We vonden dit adres niet. Vul straat en plaats zelf in."), timeout, netwerkfout en kapotte JSON (L: "maps a timeout, a network error and broken JSON to unavailable", "maps statuses"; R: "when the limit or the database fails"). Niet gemeten met de echte dienst: 400, 429, 503; timeout in de browser.
- AC4 Niet overschrijven: gehaald. L: "fills an empty field and a field it filled itself, never what the customer typed"; M: eigen straat blijft na huisnummer 1A.
- AC5 Meerdere resultaten: gehaald in unit (L: "fills in when all results agree", "does not fill in when results differ"). Niet gemeten met de echte dienst.
- AC6 Alleen Nederland: gehaald. L: "ignores a result outside the Netherlands", "refuses what the form refuses"; R: "a result outside the Netherlands is not an address for us"; L: "leaves parseCustomer as it was".
- AC7 Toegankelijk: gehaald voor wat gemeten is. M: `role="status"`, 0 px verschuiving, geen horizontale scroll op 375 en 1280, axe 0 overtredingen op 375 licht, 375 donker, 1280 licht. Niet gemeten: 200 % zoom, Engelse melding in de browser. E2E-axe op de afrekenpagina (zonder ingevuld adres): 0.
- AC8 Misbruik en limiet: gehaald in unit. R: "counts per visitor (30 per 10 minutes) and for the shop (20 per 30 s ...)", "a visitor over the limit gets 429", "the shop over its limit: 429", "a cached answer uses none of the shop-wide allowance", "an address already known is still answered when the shop's allowance is gone", "logs a class and a status, never the postcode or house number"; L: "lets an outage or our own limit rest for 45 s", cache 24 u en maximaal 500. De limiet gebruikt `allowHit` (database): niet tegen een echte database getest (`pnpm test:db` niet gedraaid; route met gestubde limiet).
- AC9 Privacy: gehaald. `docs/PRIVACY.md` en de privacyverklaring (nl, en) bijgewerkt. `LEGAL_UPDATED` = 2026-10-15 (ongewijzigd: voorwaarden en herroepingsformulier), `PRIVACY_UPDATED` = 2026-12-18 (alleen privacypagina en de sitemapregel `/privacy`); test "keeps the old date for the terms and withdrawal, and a new one for privacy". Inhoud niet juridisch beoordeeld.

## Regressie en conventiecheck

- Gedeelde onderdelen geraakt: `CheckoutView`, `CustomerFields`, `customer.ts` (regexes gedeeld), `LegalPage` (optionele `updated`), sitemap. Alle 548 unit en 163 e2e groen.
- `git diff` en nieuwe bestanden: geen secrets gevonden (grep op secret, token, key, password). Geen `any`. Geen nieuwe omgevingsvariabele nodig gevonden.
- Geen `console.log`; wel twee `console.warn` met alleen klasse en status (`src/lib/address/service.ts:27`, `src/app/api/address/route.ts:43`), getest dat er geen postcode of huisnummer in staat.
- Tijdelijke bestanden `tests/.tmp-*`: weg. `git status`: alleen verwachte bestanden; `AGENTS.md` is ongevolgd en blijft buiten de commit.
- Messages: 650 sleutels, nl en en gelijk.

## Restgevallen en voorbehouden

- Niet gemeten: HTTP 400, 429, 503 van de echte dienst; meerdere resultaten voor één adres; 200 % zoom; Engelse melding in de browser; de timeout in de browser.
- `pnpm test:db` en `pnpm build` niet gedraaid (opdracht); de route-limiet is alleen met een stub getest.
- Geen e2e voor het aanvullen (afrekenen staat in e2e uit); de browsermetingen zijn handmatig, door de lead, op de dev-server van de gebruiker.
- De 3 overgeslagen e2e-tests zijn niet onderzocht (zelfde als baseline).
- Open uit D-41: voorwaarden of licentie van de dienst, en akkoord van de eigenaar op een ontvanger zonder privacyverklaring.
