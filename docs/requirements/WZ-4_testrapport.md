# WZ-4 — Testrapport

## Samenvatting (geslaagd / niet geslaagd)

**Na-meting 2026-12-18: geslaagd, met voorbehouden (zie onderaan).** Lint, typecheck, 439 unit-tests, 149 e2e-tests, check-messages, validate-template en `pnpm audit` zijn groen of schoon. Alle negen acceptatiecriteria voldoen op de punten die meetbaar zijn; SEO (h1, canonical, robots, JSON-LD-typen) is op alle 16 gemeten pagina's gelijk aan de baseline. Twee afwijkingen van het plan: S-7 (betaalmethodes alleen als afrekenen aanstaat, besloten door de Lead) en S-8 (tekst "Toon nog n merken" in plaats van "Toon alle merken (n)"). Eén test geeft een schijngroen op het no-JS-pad (N-1).

## Omgeving en commit

- Branch `feature/wz-4-ux-quick-wins`, basis `42144b7`. Baseline: code gelijk aan `main`. Na-meting: werkboom met de WZ-4-wijzigingen, **ongecommit**.
- Windows 11, lokaal. Playwright tegen een productiebuild met de mock (`.next-e2e`, poort 3100; "many" op 3101).
- Geen verzoeken aan wonzo.nl, geen `.env` gelezen, geen `pnpm build`, geen codewijzigingen.
- Datum: 2026-12-18.

## Baseline vs na-meting

### Baseline

| Commando | Resultaat | Label |
|---|---|---|
| `pnpm lint` | exit 0, geen meldingen | GEMETEN 2026-12-18 |
| `pnpm typecheck` | exit 0 | GEMETEN 2026-12-18 |
| `pnpm test` | 33 bestanden, **426 tests geslaagd**, 0 mislukt (waarschuwing over ESM in `vitest.config.ts`, bestaand) | GEMETEN 2026-12-18 |
| `pnpm test:e2e` (mobile + desktop) | **61 geslaagd, 0 mislukt, 1 overgeslagen** (62 totaal) | GEMETEN 2026-12-18 |

De ene overgeslagen test is `shop.spec.ts:135` op mobile ("the keyboard reaches a product card…", `test.skip(isMobile, "keyboard only")`), dus bewust.

Niet gemeten in de baseline: `check-messages`, `next build`, `pnpm audit` en `validate-template` (niet gevraagd). Op te nemen in de na-meting.

### Na-meting

GEMETEN 2026-12-18, lokaal, dezelfde machine, werkboom met de WZ-4-wijzigingen (ongecommit). Niet `pnpm build` gedraaid; de e2e-run bouwt zelf een productiebuild (`.next-e2e`).

| Commando | Baseline | Na | Verschil |
|---|---|---|---|
| `pnpm lint` | exit 0 | exit 0, geen meldingen | gelijk |
| `pnpm typecheck` | exit 0 | exit 0 | gelijk |
| `pnpm test` | 33 bestanden, 426 tests | **35 bestanden, 439 tests, 0 mislukt** | +2 bestanden, +13 tests (o.a. `listing-problems`, `payment-methods`, `theme`) |
| `pnpm test:e2e` | 61 geslaagd, 1 overgeslagen (62) | **149 geslaagd, 0 mislukt, 1 overgeslagen (150)** | +88 (`wz4.spec.ts`, in beide projecten); de overgeslagen test is dezelfde bewust overgeslagen `shop.spec.ts:135` op mobile |
| `node scripts/check-messages.mjs` | niet gemeten | PASS, 643 sleutels in NL en EN | NL en EN gelijk |
| `node scripts/validate-template.mjs` | niet gemeten | PASS (0 gebroken verwijzingen, 0 decision-issues) | |
| `pnpm audit` | niet gemeten | "No known vulnerabilities found" (exit 0) | package.json is niet gewijzigd; de eerder bekende `braces`-melding (D-37) komt niet meer voor, dat is een gevolg van de eerdere dependency-PR, niet van WZ-4 |
| `pnpm build` | niet gedraaid | niet gedraaid (opdracht) | |

## Acceptatiecriteria: voor → na, bewijs

Baseline op de lokale e2e-server (mock), GEMETEN 2026-12-18. Een tijdelijke spec heeft gemeten en is verwijderd. De ruwe cijfers staan in `C:\Users\Roksess99\AppData\Local\Temp\claude\s\918648045999\scratchpad\wz4-baseline\baseline.json`. De schermafbeeldingen staan in dezelfde map (`product-375.png`, `product-1280.png`, `category-375.png`, `category-1280.png`, `category-min50-max10-375.png`, `guide-375.png`, `cart-375.png`, `dark-subcategory-375.png`, `dark-pagination-many-375.png`).

| Criterium | Baseline (voor) | Na |
|---|---|---|
| **S-4** miniaturen op 375 px | **Niet meetbaar met de mock.** De mock heeft hoogstens 1 foto per product: 0 of 1 miniatuur, 1 rij (9 producten van `/wonen` gemeten). Het aantal rijen bij 6 foto's volgt alleen uit de code (`flex-wrap` in `ProductGallery.tsx:60`, 2 rijen). | **Voldoet** (scenario "many", product 2300103, 6 foto's, 375 px). 1 rij (alle 6 knoppen dezelfde `top`), `scrollWidth` 432 > `clientWidth` 343, `overflow-x: auto`, `scroll-snap-type` met x. Lijst heeft een naam ("Foto's van …"). De ring (2 px) valt binnen het scrollgebied (marges >= 2 px). Toets: Enter op de laatste miniatuur zet `aria-current`; lightbox opent en sluit met Escape. Let op: de lijst zelf heeft geen `tabindex`/`role` (plan noemde `tabIndex`); axe (`scrollable-region-focusable`) is groen, want de knoppen zijn focusbaar. |
| **S-5** sorteren zonder "Filters" te openen | **Nee.** Er zijn 2 `select[name=sort]`, geen enkele zichtbaar op 375 px: de desktopvariant is verborgen, de mobiele zit in `<details>` "Filters" (dicht). Op 1280 px is er 1 zichtbaar (in het filterblok). Geen apart sorteerformulier (3 formulieren: zoeken, desktopfilter, mobiel filter; `sort` komt in beide filterformulieren voor). `?sort=price-asc` geeft `noindex, follow` met canonical `/wonen` (blijft zo, D-40). | **Voldoet.** Op 375 px is er 1 zichtbare `select[name=sort]` (in het eigen formulier "Sorteren"), terwijl "Filters" dicht is. Per formulier: zoeken 0, filter desktop 0, filter mobiel 0, Sorteren 1 `sort`-veld (de filterformulieren sturen `sort` alleen als verborgen veld mee wanneer er een sortering is; op een ongesorteerde pagina dus 0). e2e: kiezen verstuurt niets (3.2.2); knop "Sorteer" behoudt `min`, `max`, `brand`; filteren behoudt `sort`; zoekpagina idem. `?sort=price-asc`: `noindex, follow`, canonical `/wonen` (gelijk aan baseline). Select heeft expliciete achtergrond- en tekstkleur (gelijk aan die van de option, donker getest). Zie voorbehoud N-1 over "zonder JavaScript". |
| **S-6** koopgidstabel op 375 px | **Niet meetbaar met de mock.** De gids toont geen tabel: elke sectie meldt "te weinig op voorraad om naast elkaar te zetten" (0 tabellen, 0 productlinks), omdat de vaste id's van de gids niet in de mock staan. Gevolg: een e2e-test voor de scrollhint en de sticky kolom kan met de huidige mock niet slagen. Zie voorbehoud 1. Uit de code: `min-w-xl`, geen sticky kolom, geen hint. | **Voldoet, maar alleen aantoonbaar op de "many"-server.** Daar 1 tabel (3 links); regel "Schuif opzij voor afmetingen, prijs en levertijd" zichtbaar op 375 px en (EN) verborgen op 1280 px; eerste kolom `position: sticky`, met achtergrond en schaduw, breedte <= 140 px; links minstens 24 px hoog (gemeten minimum 80 px: dat zijn de afbeeldingslinks, de tekstlinks zijn in de test ook >= 24); geen paginabrede scroll (`scrollWidth` 375). `<table>` met `caption` en `th scope=row` blijft. Op de gewone mock (:3100) heeft de gids nog steeds 0 tabellen (ongewijzigd, voorbehoud 1 uit de baseline). |
| **S-7** betaalmethodes | **Nergens.** Winkelwagen (`main`): geen tekst, geen logo's (alleen de productfoto met `alt=""`). Voettekst: geen tekst en geen afbeeldingen. `/zo-werkt-wonzo`: geen vermelding en geen "Betalen"-kop (de zes h2's zijn "Wat is WonZo?", "Waar komen de spullen vandaan?", "Hoe lang duurt bezorging?", "Wat kost verzending?", "Wat als iets niet meer op voorraad is?", "Kan ik retourneren?"). | **Gedeeltelijk afgeweken van het plan, door de Lead besloten, en daarbinnen voldoet het.** Met afrekenen uit (e2e): 0 logo's, geen "Betalen kan met…" in winkelwagen, voettekst, `/zo-werkt-wonzo`; er is dan ook geen kop "Hoe kan ik betalen" (de zes h2's zijn ongewijzigd). De drie SVG's worden geserveerd (200) en de pagina heeft "Bijgewerkt op 18 december 2026". De toestand "aan" is **niet in de browser gemeten**, alleen in `tests/unit/payment-methods.test.ts` (rendering van component en voettekst met de vlag aan). Dat het logo van Google Pay "zichtbaar even hoog" is, is in geen enkele test gemeten (zie N-3). Acceptatiecriterium zoals geschreven ("staan … onder de knop … en in de voettekst") is dus alleen met afrekenen aan waar; dat is de nieuwe afspraak. |
| **G-1** y-positie koopknop | Op 375 px (document-y): **1248 tot 1448 px**, typisch 1288 tot 1332 (9 producten); op 1280 px 629 px. **Een product met eigen inleiding bestaat niet in de mock** (die staat in de database): niet gemeten. De koppen op een productpagina in DOM-volgorde: h1, h2 Omschrijving, (h3 Kenmerken), h2 Productgegevens, h2 Beoordelingen, h2 Fabrikant en veiligheid, h3 Waarschuwingen. | **Voldoet.** Producten zonder eigen inleiding: de koopknop staat op 375 px op exact dezelfde y als in de baseline (1308, 1288, 1292, 1308, 1332, 1288, 1308, 1448, 1248; 1280 px: 629). Er is geen leeg element (`product-intro` ontbreekt). Met eigen inleiding (scenario "many", product 2300103, 375 px): koopknop op document-y 1399, inleiding op 1643, dus de knop komt eerst; in de DOM-volgorde en in de server-HTML (inleiding staat na de koopsectie en bevat "Tweede alinea…"), op 375 en 1280 px. Koppen zakken één niveau per keer. Er is **geen vóór-meting** voor dit geval (de mock had geen inleiding): er is geen voor-waarde te vergelijken, alleen de volgorde-eis. |
| **UX-08** donker, contrast | Donkere pagina `rgb(29,26,23)`. Gekozen pil (subcategorie, ook "Alles" en paginanummer): fond `rgb(14,77,74)`, tekst wit, ring 1 px in dezelfde kleur `rgb(14,77,74)`. Tekst op pil 9,64:1. Ring tegen pagina **1,21:1**, pilfond tegen pagina 1,80:1. Dus ver onder 3:1 voor de rand. Niet-gekozen pillen hebben `ring-line`. Pagina-aanduiding in `Pagination`: zelfde stijl (alleen op de "many"-server zichtbaar). | **Voldoet.** Gekozen subcategoriepil, "Alles" en paginanummer: ring 2 px `rgb(245,236,227)` (= `--foreground`) tegen de pagina `rgb(29,26,23)` = **14,84:1** (baseline 1,21:1), minimaal 3:1 gehaald. Tekst op de pil en het pilfond zijn ongewijzigd (9,64:1; 1,80:1). Gemeten op `/wonen/opslag-en-organisatie` en op de "many"-server (`/wonen`, pagina 1). Onthoud: het 14,84 is mijn berekening uit de computed `box-shadow`, niet axe; axe heeft geen regel voor niet-tekstcontrast. |
| **S-8** merkfilter | Mock heeft 3 merken (DKD Home Decor, Home ESPRIT, InnovaGoods): alle 3 zichtbaar op 1280 px (6 selectievakjes totaal = desktop + mobiel, ids niet uniek per formulier gemeten). Geen `<details>` voor merken. **Het gedrag met meer dan 8 merken is met de mock niet te meten.** Zie voorbehoud 2. | **Voldoet, met een afwijking in de tekst.** "many", 1280 px: 8 merken zichtbaar (aflopend op aantal), 10 achter `<details>`; `details[id]` is uniek per formulier (`filters-desktop-brands`, `filters-mobile-brands`). Een merk uit het ingeklapte deel verstuurt en staat daarna buiten de vouw, aangevinkt. De normale mock (3 merken): alles zichtbaar, geen vouw. **Afwijking:** de samenvatting luidt "Toon nog 10 merken", het plan zei "Toon alle merken (n)"; de e2e-test is aangepast aan de gebouwde tekst. Zie voorbehoud N-2. |
| **S-9** productnaam in de winkelwagen | Naamlink `font-medium underline-offset-4 hover:underline`: `text-decoration-line: none` in rust, hoogte 48 px (2 regels; breedte 215 px). De eerste link in de regel is de foto (80 x 120 px, `alt=""`). | **Voldoet.** `text-decoration-line: underline` in rust (baseline: `none`); hoogte 48 px (was 48 px; >= 24). |
| **UX-14** prijsvelden | Geen hint, geen `aria-describedby` op `min`. `?min=abc` en `?min=2.5`: stil genegeerd, 9 producten, geen melding, veld leeg, geen `noindex`. `?min=50&max=10`: 0 producten, chips "Vanaf € 50" en "Tot en met € 10", lege staat "Geen producten gevonden", **geen melding dat min boven max ligt**, `noindex, follow`. `?min=25&max=100`: 6 producten, `noindex, follow`. | **Voldoet.** Vaste hint "Hele euro's, bijvoorbeeld 25", gekoppeld via `aria-describedby` aan beide velden. `?min=abc` en `?min=2.5`: 9 producten, melding "Bij "Vanaf" staat geen heel bedrag in euro's. Dat veld is niet gebruikt.", veld `aria-invalid`, geen `noindex` (gelijk aan baseline). `?min=50&max=10`: 0 producten, melding ""Vanaf" (€ 50) is hoger dan "Tot en met" (€ 10). Daardoor past er geen product.", `noindex, follow` (gelijk aan baseline). `?min=5&max=500`: geen melding. EN-variant geeft "is higher than". Unit-test van `listingQueryProblems` slaagt. |
| **Algemeen** axe | Bestaande axe-tests groen (home, categorie, zoeken, afrekenen, product, winkelwagen met product), licht thema, mobiel en desktop. Er is geen axe-test in het donker en geen op de gids. | **Voldoet.** Nieuw: axe A/AA (+2.1, 2.2 AA) op categorie, subcategorie met `?sort=price-asc&min=abc`, product, gids ("many"), product met 6 foto's, lange lijst met veel merken en winkelwagen, in licht en donker, op 375 en 1280 px, in beide projecten: 0 overtredingen. De bestaande axe-tests blijven groen. |
| **Algemeen** UX-01 | `reflow with a filled cart` groen (baseline) | Nog groen (onderdeel van de 149). |

## SEO-baseline (h1, canonical, robots, JSON-LD) — GEMETEN 2026-12-18, lokaal, `http://localhost:3100`

De typen zijn de gededuplceerde `@type`'s uit alle `application/ld+json`-blokken. "Basis" = ContactPoint, Country, MerchantReturnPolicy, OnlineStore, PostalAddress, PropertyValue (de organisatieblokken, op elke pagina).

| Pagina | h1 | canonical | robots | JSON-LD (naast de basis) |
|---|---|---|---|---|
| `/wonen` | Wonen | `/wonen` | geen | BreadcrumbList, ListItem |
| `/en/home` | Home | `/en/home` | geen | BreadcrumbList, ListItem |
| `/wonen/opslag-en-organisatie` | Opslag en organisatie | `/wonen/opslag-en-organisatie` | geen | BreadcrumbList, ListItem |
| `/en/home/storage` | Storage and organisation | `/en/home/storage` | geen | BreadcrumbList, ListItem |
| `/product/kledingorganizer-voor-40-items-plusrobe-innovagoods-1300101` | Kledingorganizer voor 40 items Plusrobe InnovaGoods | zichzelf | geen | Brand, BreadcrumbList, DefinedRegion, ListItem, MonetaryAmount, Offer, OfferShippingDetails, Product, QuantitativeValue, ShippingDeliveryTime |
| `/en/product/plusrobe-innovagoods-40-item-clothes-organiser-1300101` | Plusrobe InnovaGoods 40-item clothes organiser | zichzelf | geen | idem product |
| `/gids/opbergen-en-organiseren` | Opbergen en organiseren: wat past bij jouw ruimte? | zichzelf | geen | BreadcrumbList, ListItem (**geen ItemList**: de mock toont geen tabellen, zie voorbehoud 1) |
| `/en/guide/storage-and-organising` | Storage and organising: what suits your space? | zichzelf | geen | BreadcrumbList, ListItem |
| `/winkelwagen` | Winkelwagen | **geen canonical** | `noindex` | alleen de basis |
| `/zo-werkt-wonzo` | Zo werkt WonZo | zichzelf | geen | alleen de basis |
| `/en/how-wonzo-works` | How WonZo works | zichzelf | geen | alleen de basis |

Titels zijn ook vastgelegd in `baseline.json` (bijvoorbeeld `Wonen | WonZo`, gids: `Opbergen en organiseren: koopgids kast en keuken | WonZo`).

Varianten: `/wonen?sort=price-asc`, `?min=50&max=10` en `?min=25&max=100` geven `noindex, follow` met canonical `/wonen`. `?min=abc` en `?min=2.5` geven geen robots-meta (gewone pagina).

## SEO na de wijziging: vergelijking met de baseline — GEMETEN 2026-12-18, `http://localhost:3100`

Alle 16 pagina's uit de baseline (11 + de 5 queryvarianten) opnieuw gemeten: titel, h1, canonical, robots en de gededupliceerde JSON-LD-typen. **Geen enkel verschil.** Titels gelijk (bv. `Wonen | WonZo`, gids `Opbergen en organiseren: koopgids kast en keuken | WonZo`), exact één h1 per pagina; `/winkelwagen` heeft nog steeds geen canonical en `noindex`; `?sort=…`, `?min=50&max=10` en `?min=25&max=100` blijven `noindex, follow` met canonical `/wonen`; `?min=abc` en `?min=2.5` zonder robots-meta; het product heeft dezelfde 16 typen (Brand, BreadcrumbList, DefinedRegion, ListItem, MonetaryAmount, Offer, OfferShippingDetails, Product, QuantitativeValue, ShippingDeliveryTime + de organisatieblokken). De gids heeft op de gewone mock nog steeds geen ItemList. Vastgelegd in e2e (`SEO stays as it was`, 6 pagina's + product-JSON-LD); de resterende varianten zijn handmatig gemeten met een tijdelijke spec. **Niet vergeleken:** de gids op de "many"-server (geen baseline) en de JSON-LD van het product met eigen inleiding (de inleiding gaat vóór de tekst van BigBuy in de markering; geen baseline).

## Regressie

GEMETEN 2026-12-18. De wijziging raakt gedeelde componenten (`Listing`, `CategoryPage`, `Pagination`, `Footer`, `CartView`, `layout`, `globals.css` niet) maar niet de proxy, prijzen, betalen, orders of geplande taken.
- Alle 61 baseline-e2e-tests slagen nog (149 geslaagd in totaal, 0 mislukt); UX-01 (gevulde winkelwagen op 320, 360, 375 px) groen.
- 426 baseline-unit-tests slagen nog (439 in totaal).
- Geld: niet geraakt. Prijsopbouw, verzendkosten, korting en Mollie komen niet in de diff voor; geen autorisatie- of webhooktests nodig. Afrekenen draait met `CHECKOUT_ENABLED=false` in e2e; de checkout-axe-test is groen.
- De betaalmethodes verschijnen alleen met afrekenen aan; het uit-pad is in e2e getest, het aan-pad alleen in een unit-test.

## Conventiecheck

GEMETEN 2026-12-18 op de diff van `src`, `tests` en `messages`:
- Geen `console.log`, geen `any` in de toegevoegde regels (grep op de diff; de nieuwe, ongevolgde bestanden zijn niet in de diff en door `pnpm lint` en `typecheck` gedekt, niet apart met grep gecontroleerd).
- Teksten in beide talen: `check-messages` PASS, 643 sleutels elk.
- `.env.example` niet gewijzigd en geen nieuwe omgevingsvariabele nodig; geen secrets in de diff.
- Alt-teksten: de logo's krijgen `alt={labels[…]}` (naam van de methode); de miniaturenlijst heeft een naam.
- Aanraakdoelen: de nieuwe interactieve elementen in `Listing` zijn `min-h-11`; gidslinks `min-h-6`.
- Kleinste tekst 14 px: niet apart gemeten; er zijn geen `text-xs`-klassen in de aangeraakte componenten (grep).
- Vier toestanden: geen nieuwe pagina; de lege staat bij `min>max` is gemeten (0 producten + melding).
- Metadata: geen nieuwe pagina's.
- Logobestanden staan in `public/brand/betaalmethodes/` met `LEESMIJ.md`; of ze onbewerkt zijn (byte-gelijk aan de bron in `CarO`) is niet gecontroleerd (de bronmap valt buiten de werkmap).

## Restgevallen en voorbehouden (volledig uitgeschreven)

1. **De koopgids heeft in de mock geen tabel.** Alle drie de secties vallen terug op "te weinig op voorraad", want de gids verwijst naar vaste id's van de echte catalogus. Gevolg voor het plan: S-6 (sticky kolom, hint boven de tabel, linkhoogte 24 px) en het bijbehorende e2e-geval zijn met de huidige mock niet aan te tonen. Bovendien: de regel "Schuif opzij…" moet dan bij de tabel staan en niet verschijnen als er geen tabel is; dat is een ontwerpkeuze van de Engineer. Nodig: een fixture met minstens 2 artikelen per sectie (de mock heeft hoogstens 3 per subcategorie, de id's van de gids passen er niet bij), of een test via een unit-/componenttest met eigen gegevens. Beslissing aan de Lead.
2. **S-8 niet te meten bij meer dan 8 merken.** De mock heeft 3 merken (ook op de "many"-server, die de fixtures herhaalt, bij herhaling blijven de merken dezelfde, niet apart nagegaan). De 8-grens, "Toon alle merken (n)" en het gedrag van gekozen merken vragen een fixture met minstens 9 merken, of een unit-test op de weergave.
3. **S-4 niet te meten met meerdere foto's.** De mock heeft maximaal 1 foto per product. Het criterium "één rij bij 6 foto's" en de `scroll-snap`-gedrag kunnen niet in de e2e worden getoond zonder een fixture met meerdere foto's.
4. **G-1 met een eigen inleiding niet te meten.** Eigen inleidingen komen uit de database (`/beheer/productteksten`); de mock heeft ze niet. De baseline noemt alleen de y-positie van de koopknop zonder inleiding (1248 tot 1448 px op 375 px).
5. De baseline is gemeten in het project `desktop` met een ingesteld venster van 375 x 812 en 1280 x 900 (niet in een echt mobiel apparaatprofiel met aanraking). De uitkomsten voor lay-out en DOM zijn daar niet van afhankelijk. De themakeuze is voor de donkere meting gezet via `localStorage` (`wonzo.theme.v1`).
6. Contrastratio's zijn berekend uit de computed styles (WCAG-luminantie), niet met axe. De ring is de eerste niet-transparante schaduw (`ring-1`); de pagina-achtergrond is die van `body`.
7. De sorteervariant en de prijs-queries zijn alleen gemeten op `/wonen` (NL).
8. De tijdelijke spec in `tests/e2e/tmp/` is verwijderd; de werkboom bevat alleen de eerder gewijzigde documenten plus dit rapport. `test-results/` is door Playwright aangemaakt en weer verwijderd.

### Aanvulling na-meting (nummering N, naast de baseline-voorbehouden hierboven)

N-1. **No-JS-test voor het merkfilter toetst het gedrag niet.** In `wz4.spec.ts` ("without JavaScript") worden alleen de HTML-bytes gecontroleerd (`Toon nog n merken` en meer dan 8 `name="brand"`). Daarna staat `if (visibleForms === 0) return;`: zonder JS zijn 0 formulieren zichtbaar, dus het deel dat een ingeklapt merk aanvinkt en verstuurt wordt **nooit uitgevoerd** en de test slaagt toch. `GEMETEN` 2026-12-18: zonder JS zijn op `/wonen`, `/zoeken?q=stoel` en een subcategorie het filterformulier, het mobiele filter en het sorteerformulier aanwezig in de HTML maar niet zichtbaar (`articles` zichtbaar: 0; in de HTML 9, 2 en 3). Dat is de bekende Suspense-streaming van vóór WZ-4 (buiten de story). Gevolg: de bewering "werkt zonder JavaScript" voor S-5 (sorteren) en S-8 (merken in de vouw) is **niet gemeten in een echte no-JS-browser**; ze volgt alleen uit de opbouw (gewone GET-formulieren met een knop, `<details>` zonder script). De annotatie "no-js visible filter forms" is wel in het testresultaat vastgelegd, maar geen assertie. Advies: ofwel de test laten falen/`test.fixme` met reden, ofwel de assertie op 0 vastleggen, zodat een latere reparatie van de streaming de test activeert. **Opgevolgd door de lead (2026-12-18):** het HTML-bewijs is een eigen test, versturen zonder JS staat als `test.fixme`.

N-2. **S-8 tekst wijkt af van het plan:** "Toon nog n merken" (n = aantal ingeklapte) in plaats van "Toon alle merken (n)" (n = totaal). Plan, tests en gebouwde tekst moeten één lijn volgen; de Lead beslist welke.

N-3. **S-7 en het Google Pay-vak van 72 px:** "zichtbaar even hoog" staat in geen test en is niet gemeten, ook niet visueel (met afrekenen uit zijn de logo's niet te zien in e2e). Het aan-pad is alleen als gerenderde markup getest in Vitest. Advies: een schermafdruk of een meting met `CHECKOUT_ENABLED=true` lokaal bij de gebruiker vóór livegang.

N-4. **S-6 sticky-test:** de test zet `scrollLeft = 120` en vergelijkt de x van de eerste kolom met die van het scrollgebied, maar controleert niet dat `scrollLeft` daadwerkelijk 120 werd (tabel breder dan het gebied: 576 px tegen 343 px volgens de CSS `min-w-xl`, niet apart gemeten). De assertie op `position: sticky`, achtergrond en schaduw is wel hard. Laag risico.

N-5. **S-4 toetsenbord:** de test gebruikt `focus()` en Enter, niet Tab-toetsen. De miniaturen zijn knoppen, dus natuurlijk bereikbaar; de lijst zelf heeft geen `tabindex` (het plan noemde dat).

N-6. **G-1 zonder vóór-meting met inleiding.** Alleen de volgorde-eis is aangetoond (knop y 1399 voor inleiding y 1643 op 375 px); hoeveel scrollen het bespaart is niet te zeggen. Producten zonder inleiding zijn byte-gelijk qua positie (1248 tot 1448).

N-7. **UX-08:** het contrast van de ring (14,84:1) is berekend uit computed styles, niet door axe. De unit-test in `theme.test.ts` is niet apart beoordeeld op welke regel hij toevoegt.

N-8. **Meetbetrouwbaarheid:** e2e en meting draaien met `reuseExistingServer: false` tegen een verse productiebuild (`.next-e2e`); het Windows-profiel is een venstergrootte in Chromium (project `desktop`), geen echt aanraakapparaat. De dubbele run (mobile en desktop) voert dezelfde tests met vaste viewports uit; daarom telt "149" voor een deel dubbel. De tijdelijke spec in `tests/e2e/tmp/` en `test-results/` zijn verwijderd; ruwe cijfers staan in `C:\\Users\\Roksess99\\AppData\\Local\\Temp\\claude\\s\\918648045999\\scratchpad\\wz4-after\\` (`after.json`, `after2.json`, `seo.json`, `nojs.json` en schermafdrukken).

## Conclusie voor GATE 2

**Advies: GATE 2 passeren, met drie punten die de Lead bewust moet accepteren of oplossen.**
1. N-1: de no-JS-test is een schijngroen; geen codefout in de wijziging, wel een testzwakte. Oplossen of expliciet accepteren.
2. N-2: tekst van de merken-samenvatting wijkt af van het plan; plan of tekst aanpassen.
3. N-3: het S-7-aan-pad en de logo-hoogte zijn niet in de browser gezien; visuele controle bij de gebruiker met afrekenen aan voor GATE 4.
Geen regressie, geen SEO-verschil, geen axe-overtreding, audit schoon.
