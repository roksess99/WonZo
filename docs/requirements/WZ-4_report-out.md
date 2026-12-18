# WZ-4 — Report-out: UX-quick wins uit de audit

- **Branch:** `feature/wz-4-ux-quick-wins`, basis `42144b7` (main)
- **Datum:** 2026-12-18
- **Status:** werkboom gereed, **niet gecommit**. GATE 2 wacht op de gebruiker. GATE 3 (commit en push) en GATE 4 (uitrol en controle) zijn open.
- **Bronnen:** `WZ-4_ux-quick-wins.md` (plan, GATE 1 gegeven op 2026-12-18), `WZ-4_testrapport.md` (baseline en na-meting), de statuslijst van de werkboom, en de feiten van de lead (review, UX-toets, logo's, no-JS). `AGENTS.md` is door Next gegenereerd en hoort niet bij deze story.

Claimlabels: `GEMETEN` met datum bij een meting. Wat niet gemeten is, staat als voorbehoud. Alle gemarkeerde gaten zijn door de lead ingevuld (2026-12-18).

---

## 1. Samenvatting

- De negen acceptatiecriteria (S-4 t/m S-9, G-1, UX-08, UX-14) voldoen op wat meetbaar is (`GEMETEN` 2026-12-18, testrapport, na-meting). Op de mock is veel niet te meten; de punten die alleen op de "many"-server of in de browser te zien zijn, staan bij de voorbehouden.
- Twee afwijkingen van het plan, beide bewust: S-7 toont de betaalmethodes alleen als afrekenen aanstaat (besluit van de lead); S-8 heet de knop "Toon nog n merken" (plan aangepast, lead 2026-12-18).
- Review (reviewer): 0 blokkerende punten, de meeste opmerkingen zijn verwerkt (§ 3).
- UX-toets (ux-designer): 8 van 10 punten voldoen. S-6 en S-7 hadden een opmerking; beide gecorrigeerd (§ 3).
- SEO: h1, canonical, robots en JSON-LD zijn op 16 gemeten pagina's gelijk aan de baseline (`GEMETEN` 2026-12-18).
- Geen wijziging aan geld, prijzen, bestellingen, betalingen, database, proxy of geplande taken.
- Nog niet gezien: de betaalmethodes met afrekenen aan in een browser. Het no-JS-gedrag van S-5 en S-8 is niet gemeten.

---

## 2. Wat er veranderd is

| Criterium | Wat | Bewijs (`GEMETEN` 2026-12-18 tenzij anders vermeld) |
|---|---|---|
| **S-4** miniaturen | Onder `md` één scrollende rij (`flex-nowrap overflow-x-auto snap-x`), met een naam op de lijst. De ring valt binnen het scrollgebied. Vanaf `md` ongewijzigd. Lightbox ongewijzigd. | Scenario "many", product 2300103 (6 foto's), 375 px: één rij, `scrollWidth` 432 > `clientWidth` 343. Enter op de laatste miniatuur zet `aria-current`; lightbox opent en sluit met Escape. |
| **S-5** sorteren | Eigen formulier "Sorteren" buiten het filterblok. Kiezen verstuurt niets (3.2.2). De knop Sorteer behoudt `min`, `max`, `brand`; filteren behoudt `sort`. `name="sort"` komt per formulier één keer voor. Select met expliciete kleuren. `noindex,follow` met gewone canonical blijft (D-40). | Op 375 px één zichtbare `select[name=sort]`, "Filters" dicht. Zonder JS: niet gemeten (N-1). |
| **S-6** koopgidstabel | Eerste kolom `sticky start-0` met achtergrond, schaduw en een breedte van hoogstens 140 px. Regel "Schuif opzij voor afmetingen, prijs en levertijd" boven de tabel (NL en EN). Blijft `<table>`. Links minstens 24 px. | Scenario "many", 375 px: één tabel, drie links, regel zichtbaar, `position: sticky`, geen paginabrede scroll (`scrollWidth` 375). Gemeten minimum linkhoogte 80 px (afbeeldingslinks); tekstlinks in de test ≥ 24 px. Op de gewone mock: 0 tabellen (voorbehoud 1). |
| **S-7** betaalmethodes | Logo's iDEAL \| Wero, Apple Pay en Google Pay, met de tekst "iDEAL, Apple Pay, Google Pay of creditcard" onder de knop Afrekenen in de winkelwagen en in de voettekst. Blok "Betalen" op `/zo-werkt-wonzo`. `FACTS_UPDATED` op 2026-12-18. Alt-tekst is de naam van de methode; de tekst komt uit `messages/`. Creditcard blijft tekst, geen kaartmerken. **Alleen zichtbaar als afrekenen aanstaat** (`checkoutAvailable()`). | Met afrekenen uit (e2e): 0 logo's, geen betaaltekst, geen kop "Hoe kan ik betalen". De drie SVG's worden geserveerd (HTTP 200). Aan-pad: alleen unit-test (`payment-methods.test.ts`), niet in de browser (N-3). Logo's byte-gelijk aan de bron: SHA-256 gecontroleerd door de lead (`GEMETEN` 2026-12-18). Het bestand is onbewerkt; de regels staan in `public/brand/betaalmethodes/LEESMIJ.md`. |
| **G-1** volgorde | Koopblok staat in de DOM vóór de eigen inleiding, op alle breedtes. Inleiding blijft in de server-HTML. Koppen zakken één niveau per keer. | Zonder inleiding: koopknop op dezelfde y als in de baseline (375 px: 1248 tot 1448 px; 1280 px: 629 px). Met inleiding (many, 375 px): koopknop op y 1399, inleiding op y 1643. Geen vóór-meting met inleiding (N-6). |
| **UX-08** donker | Gekozen subcategoriepil, "Alles" en het paginanummer krijgen een ring van 2 px in `--foreground`. Geen nieuwe kleur. | Ring tegen de pagina: 14,84:1 (baseline 1,21:1). Berekend uit de computed styles (N-7). Unit-test in `tests/unit/theme.test.ts`; volgens de lead rekent die test nu echt (ring tegen pagina, vlak en petrol ≥ 3:1). |
| **S-8** merkfilter | Acht merken met de meeste artikelen (bij gelijk aantal alfabetisch), gekozen merken altijd zichtbaar. Rest achter `<details>` "Toon nog n merken" met een uniek id per formulier (`filters-desktop-brands`, `filters-mobile-brands`). Geen knop bij acht merken of minder. `brandFacet` ongewijzigd; de volgorde gebeurt in de weergave. | "Many", 1280 px: 8 zichtbaar, 10 in de vouw. Een gekozen merk uit de vouw wordt verstuurd en blijft aangevinkt. Normale mock (3 merken): geen vouw. Zonder JS: alle selectievakjes staan in de HTML; of ze werken, is niet gemeten (N-1). |
| **S-9** winkelwagen | Productnaam onderstreept in rust (`underline decoration-1`), hoogte 48 px. | Baseline `text-decoration-line: none`; na `underline`; hoogte 48 px (≥ 24). |
| **UX-14** prijsvelden | Vaste hint "Hele euro's, bijvoorbeeld 25", gekoppeld via `aria-describedby`. Pure functie `listingQueryProblems` in `src/lib/catalog/query.ts` (`"min" \| "max" \| "range"`), met unit-test `tests/unit/listing-problems.test.ts`. Melding bij een genegeerd bedrag of min boven max, veld met `aria-invalid`. Bedragen in geldopmaak in de melding. `ListingQuery` ongewijzigd. | `?min=abc` en `?min=2.5`: 9 producten, melding, `aria-invalid`, geen `noindex` (gelijk aan baseline). `?min=50&max=10`: 0 producten, melding, `noindex,follow` (gelijk aan baseline). EN-variant: "is higher than". |
| **Algemeen** | axe A/AA (incl. 2.1 en 2.2 AA), licht en donker, 375 en 1280 px, op categorie, subcategorie met varianten, product, product met 6 foto's, gids, lange merkenlijst en winkelwagen: 0 overtredingen. | `GEMETEN` 2026-12-18 (testrapport). Axe heeft geen regel voor niet-tekstcontrast; zie N-7. |

Extra tekst en sleutels: `messages/nl.json` en `messages/en.json` hebben dezelfde sleutels (643 per taal, `check-messages` PASS). Kleinste tekst 14 px is niet apart gemeten; er zijn geen `text-xs`-klassen in de aangeraakte componenten (grep, testrapport).

---

## 3. Review en UX-toets (lead)

**Review** (reviewer, 0 blokkerend). Verwerkt:
- betaalmethodes alleen als afrekenen aanstaat, in winkelwagen, voettekst en `/zo-werkt-wonzo`;
- G-1 echt getest met een testinleiding, alleen in het scenario `many` (`mockIntro` in `src/lib/catalog/texts.ts`, afgeschermd op `CATALOG_MOCK_SCENARIO=many` en zonder database);
- de contrasttest in het donkere thema rekent nu echt (zie UX-08);
- "Toon nog n merken" bij een geval van 8 merken of minder;
- logo's lazy geladen, 10 px vrije ruimte;
- geldopmaak in de melding van UX-14; `aria-invalid` in plaats van `role="status"`.

Bewust niet verwerkt: geen cache-header voor `/brand/`.

**UX-toets** (ux-designer): 8 van 10 punten voldoen. Opmerkingen bij S-6 en S-7, beide gecorrigeerd:
- S-6: de eerste kolom van de gids is op mobiel 128 px (was 192 px).
- S-7: Google Pay krijgt een vak van 72 px, zodat het zichtbaar even hoog is als de andere logo's (de pil beslaat 400 van de 742 viewBox-eenheden). De regel staat in `LEESMIJ.md`. Dit is de UX-toets van de lead; in een browser is het niet gezien (N-3).

**Afwijkingen van de werkwijze:** de engineer schreef de tests na de code, niet vooraf. De eerste e2e-run vond wel echte fouten (overflow van de pagina door de galerij, een afgeknipte ring). De ring is in de na-meting gemeten (S-4). Nagemeten door de lead (`GEMETEN` 2026-12-18): het product met 6 foto's is op 375 px 375 breed, dus de galerij veroorzaakt geen overflow meer.

Daarbij vond de lead op 320 px een ander gat: 350 px breed, ook bij het gewone product met 1 foto. De oorzaak is een lang woord in de h1 ("schoenenorganizer"), in een raster zonder kolombreedte. Dat gat bestond al vóór WZ-4, en de oude reflowtest nam een product met een korte naam.

Hersteld in `src/app/[lang]/product/[slug]/page.tsx`: `grid-cols-[minmax(0,1fr)]`, en `break-words hyphens-auto` op de h1. Nieuwe e2e-test "reflow: product with a long word in its name".

Eindstand na deze fix:
- lint en typecheck groen;
- 439 unittests;
- e2e: 151 geslaagd en 3 overgeslagen (de bewuste skip uit de baseline en 2 × de no-JS-`fixme`).

---

## 4. Checks

| Commando | Baseline (42144b7) | Na-meting | Label |
|---|---|---|---|
| `pnpm lint` | exit 0 | exit 0, geen meldingen | GEMETEN 2026-12-18 |
| `pnpm typecheck` | exit 0 | exit 0 | GEMETEN 2026-12-18 |
| `pnpm test` | 33 bestanden, 426 tests | 35 bestanden, 439 tests, 0 mislukt | GEMETEN 2026-12-18 |
| `pnpm test:e2e` | 61 geslaagd, 1 overgeslagen | 149 geslaagd, 0 mislukt, 1 overgeslagen (dezelfde `shop.spec.ts:135` op mobile) | GEMETEN 2026-12-18 |
| `node scripts/check-messages.mjs` | niet gemeten | PASS, 643 sleutels per taal | GEMETEN 2026-12-18 |
| `node scripts/validate-template.mjs` | niet gemeten | PASS | GEMETEN 2026-12-18 |
| `pnpm audit` | niet gemeten | geen bekende kwetsbaarheden; `package.json` niet gewijzigd | GEMETEN 2026-12-18 |
| `pnpm build` | niet gedraaid | niet gedraaid (opdracht); de e2e-run bouwt `.next-e2e` | |

Regressie: de 61 baseline-e2e-tests slagen nog; UX-01 (gevulde winkelwagen op 320, 360, 375 px) is groen. Geld, prijzen, verzending, korting, Mollie en de geplande taken komen niet in de diff voor; geen autorisatie- of webhooktests nodig.

SEO (`GEMETEN` 2026-12-18, 16 pagina's, `http://localhost:3100`): titel, h1, canonical, robots en gededupliceerde JSON-LD-typen zijn gelijk aan de baseline. Niet vergeleken: de gids op de "many"-server (geen baseline) en de JSON-LD van het product met een eigen inleiding (geen baseline).

De na-meting van de tester is gedaan ná alle correcties: de review, de contrasttest en de UX-toets (Google Pay 72 px, gidskolom 128 px). De aantallen hierboven gelden dus voor de eindstand. Daarna heeft de lead alleen de no-JS-test in `wz4.spec.ts` herschreven: die is opnieuw gedraaid, met 2 geslaagd en 2 als `fixme` overgeslagen, en lint is groen (`GEMETEN` 2026-12-18).

---

## 5. Afwijkingen van het plan

- **S-7, zichtbaarheid:** de methodes staan alleen met afrekenen aan. Besluit van de lead na de review. De DOM-test met afrekenen uit toont dat niets verschijnt.
- **S-8, tekst:** "Toon nog n merken" (n = aantal in de vouw), niet "Toon alle merken (n)". Het plan is aangepast (lead, 2026-12-18).
- **S-4, lijst:** de lijst heeft geen `tabIndex` of `role`; de knoppen zijn zelf focusbaar (N-5).
- **Tests:** plan stap 10 noemde `shop.spec.ts` en `pagination.spec.ts`; de e2e-tests staan in een nieuw bestand `tests/e2e/wz4.spec.ts`. Plan stap 9 noemde `catalog.test.ts`; de unit-tests staan in `listing-problems.test.ts` en `payment-methods.test.ts`.
- **`globals.css` (plan stap 9b):** dit bestand is niet gewijzigd, en dat klopt: de ring staat als klasse in `CategoryPage.tsx` en `Pagination.tsx` (`ring-[color:light-dark(var(--petrol),var(--foreground))]`), met bestaande tokens (lead, 2026-12-18).

Diff-stat (lead, 2026-12-18): 23 gewijzigde bestanden, 324 regels erbij en 105 eraf, plus de nieuwe bestanden hieronder. `AGENTS.md` (gegenereerd door Next) hoort er niet bij.

Gewijzigd (statuslijst): `docs/DECISIONS.md` (ook WZ-5 en D-41, buiten WZ-4), `docs/requirements/WZ-3_ux-audit.md`, `messages/en.json`, `messages/nl.json`, `src/app/[lang]/[category]/[sub]/page.tsx`, `src/app/[lang]/[category]/page.tsx`, `src/app/[lang]/layout.tsx`, `src/app/[lang]/product/[slug]/page.tsx`, `src/app/[lang]/winkelwagen/page.tsx`, `src/app/[lang]/zo-werkt-wonzo/page.tsx`, `src/app/[lang]/zoeken/page.tsx`, `src/components/cart/CartView.tsx`, `src/components/catalog/CategoryPage.tsx`, `src/components/catalog/GuidePage.tsx`, `src/components/catalog/Listing.tsx`, `src/components/catalog/Pagination.tsx`, `src/components/catalog/ProductGallery.tsx`, `src/components/layout/Footer.tsx`, `src/lib/catalog/provider.ts`, `src/lib/catalog/query.ts`, `src/lib/catalog/texts.ts`, `src/lib/company-facts.ts`, `tests/unit/theme.test.ts`.

Nieuw (statuslijst): `docs/requirements/WZ-4_testrapport.md`, `docs/requirements/WZ-4_ux-quick-wins.md`, `docs/requirements/WZ-5_seo-metadata-en-links.md` (WZ-5, buiten WZ-4), `public/brand/betaalmethodes/`, `src/components/layout/PaymentMethods.tsx`, `tests/e2e/wz4.spec.ts`, `tests/unit/listing-problems.test.ts`, `tests/unit/payment-methods.test.ts`.

`src/lib/catalog/provider.ts`: alleen het testscenario `many` (`multiply()`). Het geeft 6 foto's, meer dan 8 merken en de id's van de gids, zodat S-4, S-6 en S-8 te testen zijn. De gewone mock is niet geraakt. `src/lib/company-facts.ts`: `FACTS_UPDATED` staat op 2026-12-18, voor het nieuwe blok "Hoe kan ik betalen?" op `/zo-werkt-wonzo` (S-7).

---

## 6. Voorbehouden en restpunten

Van het testrapport, volledig:

1. **Koopgids zonder tabel in de gewone mock.** Gedeeltelijk gesloten: de tabel is op de "many"-server gemeten. Op de gewone mock blijft de gids 0 tabellen tonen (vaste id's van de echte catalogus).
2. **S-8 bij meer dan 8 merken.** Gesloten op de "many"-server (8 zichtbaar, 10 in de vouw).
3. **S-4 met meerdere foto's.** Gesloten op de "many"-server (6 foto's).
4. **G-1 met een eigen inleiding.** Gesloten voor de volgorde (testinleiding op "many"). Geen vóór-meting met inleiding (N-6).
5. **Meting in een venster, geen echt aanraakapparaat.** Open. Project `desktop` met 375 x 812 en 1280 x 900. Lay-out en DOM zijn daar niet van afhankelijk.
6. **Contrast berekend uit de computed styles, niet met axe.** Open (zie N-7).
7. **Sorteervariant en prijsqueries alleen op `/wonen` (NL).** Open.
8. **Tijdelijke spec en `test-results/` verwijderd.** Gesloten.

Aanvulling na-meting:

- **N-1 no-JS-test voor het merkfilter en sorteren.** Deels opgelost door de lead: het HTML-bewijs is nu een gewone test; versturen zonder JS staat als `test.fixme`. De bewering "werkt zonder JavaScript" voor S-5 en S-8 is **niet gemeten** in een echte no-JS-browser. Het gedrag volgt alleen uit de opbouw (gewone GET-formulieren met een knop, `<details>` zonder script).
- **N-2 tekst van de merkensamenvatting.** Opgelost: het plan zegt nu "Toon nog n merken" (lead, 2026-12-18).
- **N-3 S-7, aan-pad en logohoogte.** Open. Het aan-pad is alleen als markup in Vitest getest. "Zichtbaar even hoog" (Google Pay 72 px) is door de UX-toets beoordeeld, niet in de browser gemeten. Controle bij GATE 4, met afrekenen aan.
- **N-4 sticky-test van S-6.** Open, laag risico. De test zet `scrollLeft` op 120 maar controleert niet dat die waarde ook is bereikt. De assertie op `position: sticky`, achtergrond en schaduw is hard.
- **N-5 toetsenbord bij S-4.** Open, laag risico. De test gebruikt `focus()` en Enter, niet Tab. De lijst heeft geen `tabindex`.
- **N-6 G-1 zonder vóór-meting met inleiding.** Open. Alleen de volgorde is aangetoond. Hoeveel scrollen het bespaart, is niet gemeten.
- **N-7 UX-08 contrast.** Open. De 14,84:1 is berekend uit de computed styles, niet door axe. De unit-test rekent nu echt (lead); hoe die is gedraaid, staat niet in het testrapport.
- **N-8 meetbetrouwbaarheid.** Open, geen actie nodig. Tegen een verse productiebuild met `reuseExistingServer: false`. De 149 e2e-tests tellen voor een deel dubbel (mobile en desktop met vaste viewports).

Van de lead, niet in het testrapport:

- **Google Pay en de logohoogte** (zie N-3).
- **Chevron bij "Toon nog n merken"** is een suggestie, niet gedaan.
- **Geen cache-header voor `/brand/`:** bewust niet verwerkt na de review.
- **Bestaand gat, buiten WZ-4:** categoriepagina's tonen zonder JS geen productlijst en geen filters (Suspense-streaming, `GEMETEN` 2026-12-18). Gemeld aan de gebruiker als voorstel voor een eigen story.
- **Buiten deze story, beslissingen voor de eigenaar:** UX-04 (kop in één rij, O-3), UX-10 (productteksten, redactie), UX-11 (O-4), UX-16 (O-6) en de kleuren van het donkere thema (D-33, OPEN).

Van het testrapport, niet in het plan:

- De regel "Schuif opzij…" staat vanaf `md` verborgen (`md:hidden`), in beide talen. Dat is bedoeld: vanaf die breedte past de tabel zonder te scrollen.

---

## 7. Gates

| Gate | Status |
|---|---|
| GATE 1 plan | Gegeven, GO gebruiker 2026-12-18 |
| GATE 2 testresultaat | **Wacht op de gebruiker.** Advies van het testrapport: passeren, met N-1 (fixme accepteren), N-2 (opgelost) en N-3 (controle bij GATE 4). |
| GATE 3 commit en push | Open. Na expliciete GO. |
| GATE 4 uitrol en controle | Open. Uitrol door de gebruiker. |

**Controle na de uitrol (door de gebruiker, voor GATE 4):**

1. Afrekenen aanzetten (lokaal of live): de drie logo's en de tekst op winkelwagen, voettekst en `/zo-werkt-wonzo`, in NL en EN. Let op of Google Pay even hoog staat als de andere logo's (N-3).
2. Op 375 px: miniaturen in één rij die scrollt; sorteren zonder "Filters" te openen; "Toon nog n merken" opent de vouw.
3. Koopgids op mobiel: scrollhint en vaste eerste kolom. De gewone mock toont geen tabel; de echte catalogus wel.
4. Zoekadres met een ongeldig bedrag (bijvoorbeeld `?min=abc`): melding zichtbaar.
5. Donker thema: de kleuren zijn nog niet goedgekeurd (D-33).
6. `FACTS_UPDATED` staat op 2026-12-18. Wie die datum bijhoudt, is nog niet gekozen (WZ-2, § 6, punt 6).

---

## 8. Vervolgstappen

1. **Lead:** GATE 2 aan de gebruiker voorleggen, met N-1 (fixme) en N-3 (controle bij GATE 4).
2. **Lead:** vaststellen of S-7 (zichtbaarheid met afrekenen) en de tekst van S-8 als regel in `docs/DECISIONS.md` moeten. Gedaan (lead, 2026-12-18): het logboek in `docs/DECISIONS.md` heeft een regel voor WZ-4.
3. ~~Testrun na de laatste wijzigingen~~: gedaan, zie § 4.
4. **Lead:** het no-JS-gat van de categoriepagina's als eigen story (voorstel aan de gebruiker).
5. **GATE 3:** commit en push pas na GO van de gebruiker.
6. **GATE 4:** uitrol door de gebruiker, daarna de controle uit § 7.
