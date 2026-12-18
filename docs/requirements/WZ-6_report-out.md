# WZ-6 — Report-out: adres aanvullen op postcode en huisnummer

- **Branch:** `feature/wz-6-postcode-aanvullen`, vertakt van `2b8b546` (de WZ-5-commit)
- **Datum:** 2026-12-18
- **Status:** werkboom gereed, niet gecommit (statuslijst bij de start van de sessie; geen commit in de bronnen). GATE 1 is gegeven. GATE 2 wacht op de gebruiker. GATE 3 (commit en push) en GATE 4 (uitrol en controle) zijn open.
- **Bronnen:** `WZ-6_postcode-aanvullen.md` (plan, GATE 1 op 2026-12-18), `WZ-6_testrapport.md` (baseline en na-meting, met de handmatige metingen van de lead), D-41 in `docs/DECISIONS.md`, met de antwoorden van de gebruiker en de uitwerking van de lead na de review, de feiten van de lead (2026-12-18) en de statuslijst van de werkboom.

Claimlabels: `GEMETEN` met datum bij een meting. `AANNAME` waar iets niet gemeten is. `[ONTBREEKT]` waar een bron een feit niet geeft.

---

## 1. Samenvatting

- Een klant die een postcode en een huisnummer invult, krijgt straat en plaats aangevuld. Dat is op de dev-server van de gebruiker gemeten voor één testadres in Amsterdam (`GEMETEN` 2026-12-18, handmatig door de lead).
- De browser praat alleen met `POST /api/address`. De dienst krijgt alleen postcode en de cijfers van het huisnummer (`GEMETEN` 2026-12-18, unit-tests).
- Alle unit-tests zijn groen: 548 tests in 40 bestanden (baseline 492 in 37). De e2e-tests staan op 163 geslaagd en 3 overgeslagen, gelijk aan de baseline. Lint, typecheck, `check-messages`, `validate-template` en `pnpm audit` zijn groen (`GEMETEN` 2026-12-18).
- Niet gemeten: de statussen 400, 429 en 503 van de echte dienst; meerdere resultaten voor één adres; 200 % zoom; de Engelse melding in de browser; de timeout in de browser; de limiet tegen een echte database; alles live (GATE 4).
- Afwijkingen van het plan, met reden: de limiet voor de hele winkel (20 per 30 s in plaats van 50 per minuut), alleen de cijfers van het huisnummer naar de dienst, en de tests in `tests/unit/` in plaats van `tests/integration/`. Zie § 5.
- D-41 blijft OPEN. De voorwaarden van de dienst zijn niet nagelezen, en een adviseur moet de privacytekst nalezen. Zie § 6.
- Geen wijziging aan geld, de snapshot, bestellingen, statussen of idempotentie (plan, § Raakt). Geen migratie en geen opgeslagen staat in de werkboom (GEMETEN 2026-12-18 door de lead: `git status db/` is leeg, er is geen nieuwe migratie).

---

## 2. Wat er veranderd is

| Criterium | Wat | Bewijs |
|---|---|---|
| **AC1 Aanvullen** | Zodra een geldige postcode en een huisnummer er zijn, vult de hook straat en plaats in. Dat gebeurt bij het verlaten van het huisnummerveld of na 600 ms stilte. In dezelfde sessie wordt een adres niet opnieuw opgevraagd: found, not-found en ambiguous worden onthouden. De server bewaart resultaten in een LRU-cache van 500 adressen met een TTL van 24 uur (alleen postcode, huisnummer, straat en plaats). | M (`GEMETEN` 2026-12-18, lead): een testadres in Amsterdam vult straat en plaats in bij het verlaten van het veld. L: "takes street and city from one Dutch result". |
| **AC2 Via de eigen server** | De browser praat alleen met `POST /api/address`. De route volgt het patroon van `/api/checkout`: alleen POST, Origin-controle, `readJson` en een schema. Vaste host, `redirect: "error"`, timeout 3,5 s, geen retry. Alleen de cijfers van het huisnummer gaan naar de dienst. Geen naam, e-mail of IP-adres van de klant. CSP ongewijzigd (`connect-src 'self'`). | R: "only answers POST", "sends the service nothing about the customer", Origin geeft 403. L: "asks the fixed host", "does not follow a redirect". Testrapport: CSP `connect-src 'self'` ongewijzigd. |
| **AC3 Nooit blokkeren** | 404 geeft "We vonden dit adres niet. Vul straat en plaats zelf in." Een timeout, netwerkfout, kapotte JSON, 400, 429 en 503 geven de neutrale melding "unavailable". Na een storing of een eigen limiet rust de hook 45 s. Velden blijven bewerkbaar. De server controleert de bestelling met `parseCustomer`, zoals nu. | M (`GEMETEN` 2026-12-18): de 404-melding in de browser. L: "maps a timeout, a network error and broken JSON to unavailable", "maps statuses", "lets an outage or our own limit rest for 45 s". 400, 429 en 503 van de echte dienst: `AANNAME` tot de meting na livegang. |
| **AC4 Niet overschrijven** | Alleen lege velden, of velden die het aanvullen eerder zelf vulde, krijgen een nieuwe waarde. | L: "fills an empty field and a field it filled itself, never what the customer typed". M: de eigen straat blijft staan na een huisnummer met toevoeging (1A). |
| **AC5 Meerdere resultaten** | Aanvullen gebeurt alleen als straat en plaats bij alle resultaten gelijk zijn. Verschillen ze, dan wordt niets aangevuld en staat er de melding om het zelf in te vullen. | L: "fills in when all results agree", "does not fill in when results differ". Met de echte dienst niet gemeten. |
| **AC6 Alleen Nederland** | Een resultaat met `country` anders dan `nl` wordt genegeerd. Een adres buiten Nederland is geen adres voor de winkel. | L: "ignores a result outside the Netherlands", "refuses what the form refuses", "leaves parseCustomer as it was". R: "a result outside the Netherlands is not an address for us". |
| **AC7 Toegankelijk** | Eén element `role="status"` onder het huisnummer, altijd in de DOM, met een gereserveerde hoogte (`min-h-15`). Geen verplaatsing van de focus, geen `aria-invalid` bij het aanvullen. Vijf teksten in NL en EN. | M (`GEMETEN` 2026-12-18): `role="status"`; 0 px verschuiving; geen horizontale scroll op 375 en 1280 px; axe 0 overtredingen op 375 px licht, 375 px donker en 1280 px licht. E2E-axe op de afrekenpagina (zonder ingevuld adres): 0. Niet gemeten: 200 % zoom en de Engelse melding in de browser. |
| **AC8 Misbruik en limiet** | Per bezoeker hoogstens 30 aanvragen per 10 minuten (`allowHit`). Voor de hele winkel 20 per 30 s; dat telt alleen bij een echte aanroep van de dienst. Een antwoord uit de cache gebruikt dat budget niet. Over de limiet geeft de route 429 zonder de dienst aan te roepen. Een logregel bevat alleen klasse en status. | R: "counts per visitor (30 per 10 minutes) and for the shop (20 per 30 s ...)", "a visitor over the limit gets 429", "the shop over its limit: 429", "a cached answer uses none of the shop-wide allowance", "logs a class and a status, never the postcode or house number". De limiet is alleen met een stub getest, niet tegen een echte database (`pnpm test:db` niet gedraaid). Afwijking van het plan voor de winkellimiet: § 5. |
| **AC9 Privacy** | `docs/PRIVACY.md` krijgt een regel bij de dataflows en de ontvanger, met "geen voorwaarden of privacyverklaring gevonden; akkoord gebruiker 2026-12-18". De openbare privacyverklaring (NL en EN) krijgt de datum `PRIVACY_UPDATED` 2026-12-18, ook in de sitemap (`/privacy`). De voorwaarden en het herroepingsformulier houden `LEGAL_UPDATED` 2026-10-15. | Testrapport: testbestand `tests/unit/legal-dates.test.ts`, test "keeps the old date for the terms and withdrawal, and a new one for privacy". De inhoud van de privacytekst is niet juridisch beoordeeld. |

---

## 3. Review en beveiligingscheck

**Review van de lead.** Verwerkt:
- De privacytekst zegt "kunnen vinden" in plaats van "gepubliceerd". De zin over de EU is afgezwakt.
- Een 400 van de dienst is "unavailable", niet een gewoon antwoord.
- Na een storing rust de hook 45 s. De storing wordt niet voor de hele sessie onthouden.
- De hook heeft een eigen timeout van 6 s.
- De privacyverklaring heeft een eigen datum.
- De limiet voor de hele winkel was eerst 25 per 30 s en is 20 per 30 s geworden. De lead noemt als reden dat tellen in vaste vensters anders tot 75 per minuut kan geven.
- Alleen de cijfers van het huisnummer gaan naar de dienst.
- `redirect: "error"` op de fetch.
- Een databasefout geeft 503. Zonder database staat de route niet open.
- Gereserveerde hoogte met `min-h-15`.

**Niet verwerkt, alleen gemeld** (bestaand gedrag buiten WZ-6):
- De limiet per bezoeker is te omzeilen via `X-Forwarded-For` (`src/lib/http.ts`). Het plafond voor de hele winkel houdt het tegen.
- `readJson` leest de hele body als `content-length` ontbreekt.
- Lokaal zonder database ziet de ontwikkelaar altijd "lukt nu niet".

**Beveiliging en privacy door de reviewer** (plan, § Testaanpak): De reviewer-agent beoordeelde beveiliging (SSRF, Origin-controle, rate limits, logging), AVG, toegankelijkheid en conventies (2026-12-18). Er was niets blokkerend. De 11 punten die moesten of konden zijn verwerkt, zie hierboven. Wat alleen gemeld is, staat bij "Niet verwerkt".

**Tests eerst rood:** Ja. In de eerste ronde faalden `address-lib.test.ts` en `address-route.test.ts` op ontbrekende modules, vóór de implementatie. In de ronde na de review faalden 13 tests vóór de wijziging. De tekst- en opmaakwijzigingen hebben geen test (implementatierapport van de engineer).

---

## 4. Checks

| Commando | Baseline (vóór de wijziging) | Na-meting | Label |
|---|---|---|---|
| `pnpm lint` | 0 meldingen | 0 meldingen | GEMETEN 2026-12-18 |
| `pnpm typecheck` | geslaagd | geslaagd | GEMETEN 2026-12-18 |
| `pnpm test` | 37 bestanden, 492 tests | 40 bestanden, 548 tests (+56), alle geslaagd | GEMETEN 2026-12-18 |
| `pnpm test:e2e` | 163 geslaagd, 3 overgeslagen | 163 geslaagd, 3 overgeslagen, 0 mislukt | GEMETEN 2026-12-18 |
| `node scripts/check-messages.mjs` | 645 sleutels | 650 sleutels per taal (+5), nl en en gelijk | GEMETEN 2026-12-18 |
| `node scripts/validate-template.mjs` | 0 problemen | 0 problemen | GEMETEN 2026-12-18 |
| `pnpm audit` | schoon | schoon | GEMETEN 2026-12-18 |
| `pnpm test:db` | niet gedraaid (opdracht) | niet gedraaid | |
| `pnpm build` | niet gedraaid (opdracht) | niet gedraaid; de e2e-run bouwt zelf met `next build --webpack` | |

**Overig:**
- Er is geen e2e-test voor het aanvullen zelf. In de e2e-omgeving staat afrekenen uit (`CHECKOUT_ENABLED=false`). Het plan vroeg dat niet (GATE 1, vraag 5).
- Conventies (`GEMETEN` 2026-12-18, grep op de diff): geen secrets, geen `any`, geen `console.log`. Er zijn twee `console.warn`-regels met alleen klasse en status (`src/lib/address/service.ts`, `src/app/api/address/route.ts`). Een test controleert dat er geen postcode of huisnummer in staat.
- Tijdelijke bestanden `tests/.tmp-*` zijn verwijderd.
- `AGENTS.md` is ongevolgd en blijft buiten de commit.
- Diff-stat: 29 bestanden, 1.525 regels erbij en 12 eraf, inclusief de documenten (GEMETEN 2026-12-18, `git diff --stat` met de nieuwe bestanden).

**Gewijzigde bestanden** (statuslijst bij de start van de sessie):
- `docs/DECISIONS.md`, `docs/PRIVACY.md`
- `messages/en.json`, `messages/nl.json`, `messages/legal/en.json`, `messages/legal/nl.json`
- `src/app/[lang]/privacy/page.tsx`, `src/components/legal/LegalPage.tsx`, `src/lib/i18n/legal.ts`, `src/lib/sitemap.ts`
- `src/components/checkout/CheckoutView.tsx`, `src/components/checkout/CustomerFields.tsx`, `src/lib/orders/customer.ts` (alleen een export)

**Nieuwe bestanden:**
- `docs/requirements/WZ-6_postcode-aanvullen.md`, `docs/requirements/WZ-6_testrapport.md`, `docs/requirements/WZ-6_report-out.md`
- `src/app/api/address/` (route), `src/lib/address/` (normalize, parse, cache, client, service, state), `src/components/checkout/useAddressLookup.ts`
- `tests/unit/address-lib.test.ts`, `tests/unit/address-route.test.ts`, `tests/unit/address-stub.ts`, `tests/unit/legal-dates.test.ts`

---

## 5. Afwijkingen van het plan

- **Limiet voor de hele winkel:** het plan (AC8) noemt hoogstens 50 per minuut. Gebouwd is 20 per 30 s. De lead verlaagde de limiet na de review (zie § 3). De gebruiker heeft deze waarde nog niet bevestigd. Dat hoort bij de open vraag over de 60 per minuut van de dienst (D-41).
- **Alleen de cijfers van het huisnummer** gaan naar de dienst. Het plan en D-41 spreken van "huisnummer". Het effect van een toevoeging op het aantal resultaten is niet gemeten.
- **Storing bij 400:** de lead heeft besloten dat een 400 "unavailable" is. Het plan noemde 400 niet.
- **Hook-timeout van 6 s** naast de timeout van 3,5 s van de dienst. Het plan noemde één timeout.
- **Afkoelen van 45 s** na een storing, in plaats van de storing voor de hele sessie te onthouden (lead, review).
- **Tests in `tests/unit/`** in plaats van `tests/integration/`. Integratietests draaien alleen met een database. De route is getest met een gestubde `allowHit`. De fake van de dienst staat in `tests/unit/address-stub.ts`.
- **Volgens het plan, geen afwijking:** geen Playwright-test voor het aanvullen (GATE 1, vraag 5).

---

## 6. Voorbehouden en restpunten

1. **Statussen van de echte dienst (400, 429, 503)** niet gemeten. `AANNAME` tot de meting na livegang. Open, GATE 4.
2. **Meerdere resultaten voor één adres** niet gemeten met de echte dienst. Open.
3. **200 % zoom** niet gemeten. Open.
4. **Engelse melding in de browser** niet gemeten. Open.
5. **Timeout in de browser** niet gemeten. Open.
6. **Limiet tegen een echte database** niet gemeten; `pnpm test:db` niet gedraaid. De route-limiet is alleen met een stub getest. Open.
7. **De 60 per minuut van de dienst:** na de livegang meten of dat genoeg is (D-41). Open.
8. **Voorwaarden of licentie van de dienst** niet gevonden. D-41 zegt: GitHub nalezen. Open.
9. **Privacytekst** is door Claude geschreven. Een adviseur moet hem nalezen. Juridisch niet beoordeeld. Open.
10. **Akkoord voor de ontvanger zonder privacyverklaring:** de gebruiker heeft op 2026-12-18 akkoord gegeven (feiten van de lead). D-41 noemt bij "te beantwoorden" nog "akkoord van de eigenaar". Het akkoord van de gebruiker staat in D-41 ("Akkoord met deze ontvanger"). De vraag in de lijst "Te beantwoorden" van D-41 is daarmee beantwoord. D-41 blijft OPEN tot de eigenaar het besluit vaststelt.
11. **Toevoeging van het huisnummer** wordt niet meegestuurd. Het effect is niet gemeten (zie § 5).
12. **Limiet per bezoeker** is te omzeilen via `X-Forwarded-For` (bestaand gedrag in `src/lib/http.ts`). Het plafond voor de hele winkel houdt het tegen. Buiten WZ-6. Open.
13. **`readJson`** leest de hele body als `content-length` ontbreekt (bestaand gedrag). Buiten WZ-6. Open.
14. **Lokaal zonder database** ziet de ontwikkelaar altijd "lukt nu niet". Open.
15. **Volgorde van de merge:** WZ-5 staat nog niet op `main` (plan). De branch is vertakt van `2b8b546`, de WZ-5-commit. De WZ-5-report-out is geschreven vóór de commit (GATE 3, `2b8b546`). De gates daarin zijn bijgewerkt. Volgorde: eerst WZ-5 mergen, daarna WZ-6. Dan toont de PR van WZ-6 alleen zijn eigen wijzigingen.
16. **Drie overgeslagen e2e-tests** zijn niet onderzocht. Dat is hetzelfde als in de baseline. Open.
17. **Geen e2e-test voor het aanvullen.** Afrekenen staat in e2e uit. Bekende lacune.

---

## 7. Gates

| Gate | Status |
|---|---|
| GATE 1 plan | Gegeven, GO gebruiker 2026-12-18. De vijf voorstellen zijn akkoord. Toestemming voor de handmatige controle met een paar echte aanvragen naar de dienst. |
| GATE 2 testresultaat | Open. Wacht op de gebruiker. |
| GATE 3 commit en push | Open. Na expliciete GO. |
| GATE 4 uitrol en live gecontroleerd | Open. Uitrol door de gebruiker. |
| D-41 | OPEN. Claude zet D-41 niet op DECIDED. |

**Controle na de uitrol** (door de gebruiker): Opgesteld door de lead, op basis van de punten die niet gemeten zijn:
1. Een echt Nederlands adres: straat en plaats worden ingevuld, de melding staat onder het huisnummer, en de velden blijven bewerkbaar.
2. Een adres dat niet bestaat: de melding "We vonden dit adres niet…" verschijnt, en de klant kan gewoon verder.
3. Een huisnummer met toevoeging bij een adres met meerdere resultaten: er wordt niets aangevuld als de resultaten verschillen.
4. Een trage verbinding: de klant kan verder typen en afrekenen, en er verschijnt een neutrale melding.
5. De Engelse afrekenpagina: de meldingen staan in het Engels.
6. Zoom op 200 %: het formulier en de melding worden niet afgesneden.
7. De privacyverklaring in NL en EN: de regel over het opzoeken van adressen staat erin, en een adviseur heeft hem nagelezen.
8. Na de livegang: of 60 per minuut van de dienst genoeg is, en welke statussen de dienst teruggeeft. Per storing schrijft de server een regel met klasse en status (`AANNAME` dat dit de bron is). Er staat geen postcode of huisnummer in.

**Rollback** (plan): de hook uitzetten met één regel, of de commit terugdraaien. Er is geen migratie en geen opgeslagen staat.

---

## 8. Vervolgstappen

1. **Lead:** GATE 2 aan de gebruiker voorleggen, met de voorbehouden uit § 6.
2. **Gebruiker:** de winkellimiet bevestigen (20 per 30 s tegenover 50 per minuut in het plan) (§ 5).
3. **Adviseur:** de privacytekst in NL en EN nalezen. De voorwaarden van de dienst nalezen (D-41).
4. **Gebruiker:** beslissen of D-41 op DECIDED gaat, met de woorden van de gebruiker en de datum. Claude zet D-41 zelf niet op DECIDED.
5. **GATE 3:** commit en push pas na GO van de gebruiker. Vooraf de merge-volgorde van WZ-5 en WZ-6 vastleggen (§ 6, punt 15).
6. **GATE 4:** uitrol door de gebruiker. Daarna de controle uit § 7.
