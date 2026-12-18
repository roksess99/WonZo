# WZ-5 — Report-out: SEO, metadata en interne links

- **Branch:** `feature/wz-5-seo-metadata-en-links`, basis `32fcbc7` (main)
- **Datum:** 2026-12-18
- **Status:** gecommit en gepusht als `2b8b546` op `feature/wz-5-seo-metadata-en-links` (GATE 2 en 3, GO gebruiker 2026-12-18). GATE 4 (uitrol en controle) is open.
- **Bronnen:** `WZ-5_seo-metadata-en-links.md` (plan, GATE 1 gegeven op 2026-12-18, met de uitbreiding T-8, T-9 en T-10 van de gebruiker van 2026-12-18), `WZ-5_testrapport.md` (baseline, SEO-check van de specialist en de na-meting), de statuslijst van de werkboom, en de feiten van de lead (review en verwerkte punten). `AGENTS.md` is door Next gegenereerd en hoort niet bij deze story.

Claimlabels: `GEMETEN` met datum bij een meting. Wat niet gemeten is, staat als voorbehoud. Wat ontbreekt in de bronnen, staat als `[ONTBREEKT]`.

---

## 1. Samenvatting

- De acceptatiecriteria van het plan (T-3 titel, T-3 description, S-2, I-1, T-7, T-8, T-9, T-10 en de algemene punten) voldoen op wat lokaal is gemeten (`GEMETEN` 2026-12-18, na-meting). Met de mock is niet alles te zien; de punten die alleen met echte data of in de browser te zien zijn, staan in § 6.
- Er zijn geen blokkerende punten uit de review of de SEO-check. De punten die wel gelden, zijn verwerkt (§ 3).
- Afwijkingen van het plan zijn bewust gemaakt en staan in § 5. De belangrijkste: de prop `eager` op `ProductGrid` (niet in het plan), een materiaalwoordenlijst die een aanname van de engineer is, en de lijst functiewoorden die is uitgebreid.
- Geen wijziging aan geld, prijzen, bestellingen, betalingen of de geplande taken. Geen databasewijziging en geen migratie.
- Nog niet gemeten: echte BigBuy-omschrijvingen, subcategorieën met meer dan 4 producten, het uitverkocht-pad van "Meer in" in de browser, de Rich Results Test en de live site (GATE 4).

---

## 2. Wat er veranderd is

| Criterium | Wat | Bewijs (`GEMETEN` 2026-12-18 tenzij anders vermeld) |
|---|---|---|
| **T-3 titel** | `metaTitle` in `src/lib/seo.ts`. Een naam die met " \| WonZo" boven 60 tekens komt, verliest eerst maat- en materiaaltokens aan het einde en wordt daarna op een heel woord afgekapt. Geldt voor `<title>`, `og:title` en `twitter:title`. De h1, het adres, de canonical en `Product.name` houden de volledige naam. Een ingekorte titel eindigt niet op een functiewoord. "…" staat erachter bij afkappen op een woord. | Mock, NL en EN, vóór de bouw: boven 60 tekens 4 van 20 (NL) en 3 van 20 (EN). Na de bouw (e2e): de producten 1300107, 1300109 en 1300122 en EN 1300107 hebben een titel van hoogstens 60 tekens, `og:title` hoogstens 52, en de h1 blijft meer dan 100 tekens. Unit: `tests/unit/seo.test.ts`. |
| **T-3 description** | `metaDescription`: hoogstens 155 tekens, afgekapt op een zinseinde. Lukt dat niet, dan op een heel woord. HTML-entiteiten worden omgezet (`&deg;` wordt `°`); controletekens en surrogaten blijven staan. De eigen inleiding (D-07) gaat vóór de tekst van de leverancier. | e2e op 1300104: `30 °C`, geen entiteit, hoogstens 155 (vóór de bouw `&deg;C`). Unit in `seo.test.ts`: zinseinde, woordgrens, entiteiten, en "pagina 12" en "page 12" blijven hoogstens 155. |
| **S-2 Article** | `articleJsonLd` in `src/lib/structured-data.ts`, op de koopgids. `headline` is de h1. `datePublished` en `dateModified` zijn 2026-12-08, de datum die de gebruiker op 2026-12-18 heeft bevestigd en die gelijk is aan de zichtbare "Bijgewerkt op". `author` en `publisher` staan inline als Organization (`@id` `/#organization`, naam WonZo). `inLanguage` is de taal van de pagina. Geen sterren (D-12). `og:type` is `article`. | e2e, NL en EN: `headline` gelijk aan de h1, datums gelijk aan `<time datetime>`, `author` en `publisher` inline met `@type`, `@id`, `name` en `url`, geen rating, `og:type` article. Unit: `tests/unit/guides.test.ts`. |
| **I-1 Meer in** | `relatedProducts` in `src/lib/catalog/related.ts` (puur, zonder databasequery). Het kiest artikelen uit dezelfde subcategorie, op voorraad, zonder het artikel zelf; hoogstens 4; gesorteerd op het prijsverschil met `id` als tie-break. Het blok "Meer in {sub}" staat onder het koopblok van een product dat te koop is. De kop is een link naar de subcategorie. Zonder kandidaten geen blok. Het uitverkocht-pad krijgt geen blok (alleen in de code). `ProductGrid` krijgt de prop `eager` (standaard `true`; het blok gebruikt lazy). Nieuwe sleutel `product.related`. | e2e: h2 "Meer in Opslag en organisatie" (EN "More in Storage and organisation"), 2 kaarten (mock), niet het artikel zelf, na het koopblok, de kop is een link naar `/wonen/opslag-en-organisatie`. Product 1300124, alleen in zijn subcategorie: geen blok (e2e). Unit: `tests/unit/related.test.ts`. |
| **T-7 404** | `not-found.tsx`: de eigen `<title>` en `<meta>` zijn weg. De layout van `[lang]` heeft geen standaardtitel en -description meer (`default: ""`); elke pagina zet ze zelf. De volledige titel op de 404 is "Pagina niet gevonden \| WonZo". `pageMetadata` heeft `title.absolute` voor de titel "WonZo". | Vóór de bouw (e2e, na hydratatie): 2 `head title` en 2 `meta[name=description]`. Na de bouw (e2e, eerste HTML en DOM na hydratatie, networkidle plus 2,5 s): precies 1 `head title` en 1 `meta[name=description]`, NL "Pagina niet gevonden \| WonZo", EN "Page not found \| WonZo". De grens in de test is nu `=== 1` (was `<= 2`). |
| **T-8 merknaam** | Geen dubbele merknaam in de titel. "Zo werkt WonZo" en "How WonZo works" hebben nu één merknaam; `/beoordelingen` heeft een absolute titel. | e2e `every route has its own title and description` (19 paden, geen "\| WonZo \| WonZo"). Specialist: titels 14 en 15 tekens. Unit: `seo.test.ts`. |
| **T-9 zoeken** | De zoekpagina heeft een eigen description en blijft `noindex`. | `src/app/[lang]/zoeken/page.tsx`. Specialist: description 122 tekens, niet die van de startpagina; `noindex`, geen canonical. e2e `search, cart and checkout are noindex...` groen. |
| **T-10 vaste teksten** | `listingMetadata` kapt de vaste tekst op 155, ook met " — pagina N". | Unit in `seo.test.ts`, ook met " — pagina 12". Specialist (poort 3101, scenario many): `?pagina=2` heeft een description van 154. Alle gemeten descriptions liggen tussen 59 en 154. |
| **Algemeen** | Elke pagina onder `[lang]` heeft een eigen titel en description. Bewaakt door `tests/unit/page-metadata.test.ts` en de e2e-test over 19 paden. | Specialist: 18 paginatypen, elk met precies één niet-lege titel. Lead: de bewakingstest is groen. |
| **Algemeen (koppen)** | Koppen zakken één niveau per keer. | e2e I-1 en de eigen meting van de tester: niveaus `1 2 3 3 2 2 2 2 3` op een productpagina met "Meer in". |
| **Algemeen (JSON-LD product)** | De JSON-LD van het product verandert niet. | e2e `the product page keeps its JSON-LD types` (`wz4.spec.ts`) groen. |
| **Algemeen (tekst)** | NL en EN hebben dezelfde sleutels. | `check-messages`: 645 sleutels per taal (vóór de bouw 643). |

---

## 3. Review en SEO-check

**Review** (lead). Verwerkt:
- geen functiewoord aan het einde van een ingekorte titel;
- de description blijft hoogstens 155 tekens, ook met " — pagina 12";
- controletekens en surrogaten worden niet gedecodeerd;
- het commentaar is gecorrigeerd;
- T-7 is alsnog gehaald via optie (c): de layout heeft geen standaardtitel meer. De reviewer noemde nog twee andere opties: (a) de titel in de layout per pad zetten (kan niet zonder het pad te kennen) en (b) `global-not-found` (experimenteel, met een eigen `<html>`, buiten WZ-5).

**SEO-check** (specialist, `GEMETEN` 2026-12-18, lokaal, eerste HTML met curl, geen JavaScript). Geen blokkerende bevinding. Verwerkt:
- **S-2a:** `author` en `publisher` staan inline als Organization, niet alleen als verwijzing met `@id`.
- **S-2c:** `og:type` op de gids is `article`.
- **I-1b:** de kop "Meer in" is een link naar de subcategorie.
- **Bewakingstest:** `tests/unit/page-metadata.test.ts` en de e2e-test over 19 paden.

Bewust niet gedaan:
- een `image` in Article: pas zinvol als de gids een eigen afbeelding krijgt (S-2b);
- linkequity bij producten met een afwijkende prijs: pas live te meten (I-1c);
- samenvallende ingekorte titels: te tellen met BigBuy-data (T-3a).

**Afwijkingen van de werkwijze:** de tests van de bewaking konden niet eerst rood zijn. De e2e-tests konden ook niet eerst rood draaien, omdat de build de ontbrekende modules typecheckt. Alleen de 404-test is rood gemeten.

---

## 4. Checks

| Commando | Baseline (32fcbc7) | Na-meting | Label |
|---|---|---|---|
| `pnpm lint` | 0 meldingen | 0 meldingen | GEMETEN 2026-12-18 |
| `pnpm typecheck` | geslaagd | geslaagd | GEMETEN 2026-12-18 |
| `pnpm test` | 35 bestanden, 439 tests | 37 bestanden, 492 tests, alle geslaagd | GEMETEN 2026-12-18 |
| `pnpm test:e2e` | 154: 151 geslaagd, 3 overgeslagen | 166: 163 geslaagd, 0 mislukt, 3 overgeslagen (dezelfde 3 als de baseline) | GEMETEN 2026-12-18 |
| `node scripts/check-messages.mjs` | 643 sleutels | PASS, 645 sleutels per taal | GEMETEN 2026-12-18 |
| `node scripts/validate-template.mjs` | geslaagd | PASS, 0 gebroken verwijzingen | GEMETEN 2026-12-18 |
| `pnpm audit` | geen bekende kwetsbaarheden | geen bekende kwetsbaarheden | GEMETEN 2026-12-18 |
| `pnpm build` | niet gedraaid (opdracht) | niet gedraaid; de e2e-run bouwt `.next-e2e` met `next build --webpack` | |

Overig:
- **Axe:** de bestaande axe-suites (in de 166 e2e-tests) zijn groen. Op de productpagina met "Meer in" (`/wonen/opslag-en-organisatie`, eerste product): 0 overtredingen op WCAG 2.0 A/AA, 2.1 A/AA en 2.2 AA, licht en donker, 375 en 1280 px (`GEMETEN` 2026-12-18, tijdelijke spec, daarna verwijderd).
- **Regressie:** de JSON-LD-types van het product en de h1, canonical en robots van de baseline blijven gelijk (testrapport, SEO-check).
- **Vitest:** dezelfde ESM-waarschuwing over `vitest.config.ts` als in de baseline. Geen gevolg.
- **Conventies:** geen `console.log`, geen `any`, geen secrets in de toegevoegde regels (`GEMETEN` 2026-12-18, `git diff`). `layout.tsx` meldt "LF will be replaced by CRLF" (regeleinden, geen inhoud).
- **Gewijzigd** (statuslijst, 17 bestanden): `docs/DECISIONS.md`, `docs/requirements/WZ-5_seo-metadata-en-links.md`, `messages/en.json`, `messages/nl.json`, `src/app/[lang]/gids/[slug]/page.tsx`, `src/app/[lang]/layout.tsx`, `src/app/[lang]/not-found.tsx`, `src/app/[lang]/product/[slug]/page.tsx`, `src/app/[lang]/zoeken/page.tsx`, `src/components/catalog/GuidePage.tsx`, `src/components/catalog/ProductGrid.tsx`, `src/lib/guides/index.ts`, `src/lib/seo.ts`, `src/lib/structured-data.ts`, `tests/e2e/shop.spec.ts`, `tests/unit/guides.test.ts`, `tests/unit/seo.test.ts`.
- **Nieuw** (statuslijst): `docs/requirements/WZ-5_testrapport.md`, `src/lib/catalog/related.ts`, `tests/unit/page-metadata.test.ts`, `tests/unit/related.test.ts`.
- **Diff-stat** (regels erbij en eraf): 23 bestanden, 1.097 regels erbij en 22 eraf, inclusief de documenten (GEMETEN 2026-12-18, `git diff --stat` met de nieuwe bestanden).

---

## 5. Afwijkingen van het plan

- **Prop `eager` op `ProductGrid`:** niet in het plan. Standaard `true`; het blok "Meer in" gebruikt `lazy`.
- **"…" bij afkappen:** het staat erachter bij afkappen op een woord en niet bij afkappen op een zinseinde. Het plan zegt "zonder '…' midden in een zin"; de uitleg van de engineer is dat dit alleen geldt voor het afkappen op een woord.
- **Materiaalwoordenlijst in `metaTitle`:** een AANNAME van de engineer. Nog niet door de gebruiker bevestigd; voorgelegd bij GATE 2.
- **Lijst functiewoorden:** uitgebreid met op, the, a, an en to.
- **Layout zonder standaardtitel:** optie (c) uit de review (zie § 3). Dit is een wijziging van de werkwijze ten opzichte van de eerste opzet van het plan (stap 5: "eigen `<title>` en `<meta>` weg als de e2e-test dat toelaat").
- **Tests niet eerst rood:** zie § 3.

---

## 6. Voorbehouden en restpunten

1. **Echte BigBuy-data niet gemeten.** Dit geldt voor lange omschrijvingen (de mock heeft hoogstens 122 tekens), entiteiten in echte teksten, titelbotsingen na afkappen (T-3a), subcategorieën met meer dan 4 producten en de rangschikking op prijsafstand. Open.
2. **Uitverkocht-pad van "Meer in".** Alleen de code en de unit-test; niet in de browser gezien. Open.
3. **`image` in Article** (S-2b): niet toegevoegd. Bewust, tot de gids een eigen afbeelding heeft.
4. **Linkequity (I-1c):** live meten hoeveel inkomende "Meer in"-links elk product heeft. Pas als veel producten er nul hebben, iets wijzigen. Open.
5. **`dateModified` met de hand:** het moet bij elke inhoudelijke wijziging van de gids worden bijgewerkt. Dit is een procedurele afspraak; de code doet het niet zelf. Open.
6. **Keuze prijsverschil en vier kaarten (I-1):** de lead heeft dit gekozen; het is een AANNAME dat het de klant helpt. Het stond al in het plan dat de gebruiker bij GATE 1 (2026-12-18) goedkeurde, en staat nu in de beslislog van `docs/DECISIONS.md` (rij WZ-5, 2026-12-18).
7. **Rich Results Test en Search Console:** niet lokaal mogelijk. De Article-validiteit is beoordeeld tegen de Google-documentatie (geraadpleegd 2026-12-18). Open, GATE 4.
8. **Restrisico bij de titels:** een nieuwe pagina zonder eigen metadata krijgt een lege titel (`title.default` is `""`) en geen description. De bewakingstest dekt de `page.tsx`-bestanden. `error.tsx` (de client-grens) heeft geen metadata. De bewakingstest controleert alleen `page.tsx`. Een `error.tsx` is een clientcomponent en kan geen metadata exporteren, dus daar valt niets te bewaken.
9. **Gevonden door de lead bij de laatste controle (GEMETEN 2026-12-18):** na een klik naar een productpagina is de titel even leeg. Next stuurt de metadata van een dynamische pagina na de rest van de pagina. Vóór WZ-5 stond er in dat moment de titel van de startpagina, wat ook niet klopte; nu staat er niets. Daarna komt de goede titel: de axe-test wacht er nu op en is 40 van 40 keer groen (`--repeat-each=5`). De eerste HTML die zoekmachines krijgen, heeft de titel meteen. Ook toegevoegd: de axe-test controleert nu een productpagina waarop het blok "Meer in" staat (`tests/e2e/wz4.spec.ts`). Eindstand na deze wijziging: lint 0, typecheck in orde, e2e 163 geslaagd en 3 overgeslagen.
9. **Pagina's zonder description:** `/bestelling/[token]` en `/beoordelen/[token]` hebben geen description meer (voorheen die van de layout). Het zijn `noindex`-pagina's, dus er is geen gevolg voor zoekmachines.
10. **Aanbeveling van de tester:** in de axe-test van `tests/e2e/wz4.spec.ts` een `expect` toevoegen op de h2 "Meer in". Die test kiest nu het eerste product van `/wonen` zonder te controleren of het blok er staat. Niet gedaan; de tester wijzigt geen bestaande suites buiten de opdracht. Open.
11. **Bijkomstigheden, geen gevolg:**
    - Tijdens de baseline probeerde de tester per ongeluk alle `node.exe`-processen te stoppen. Dat is geweigerd en niet uitgevoerd; alleen de eigen server is gestopt.
    - De eerste poging van de specialist schreef een mislukte bouw in `.next` (gitignored). Een volgende bouw vervangt die.
    - `og:title` zonder merknaam is bewust: Google gebruikt de `<title>`.
12. **Niet in WZ-5, al gedekt:** de dubbele merknaam op "Zo werkt WonZo" (T-8) en de description van de startpagina op zoekpagina's (T-9) zijn in deze story opgelost.

---

## 7. Gates

| Gate | Status |
|---|---|
| GATE 1 plan | Gegeven, GO gebruiker 2026-12-18 |
| GATE 2 testresultaat | Gegeven, GO gebruiker 2026-12-18. De materiaalwoordenlijst is met die GO aanvaard. |
| GATE 3 commit en push | Gegeven, GO gebruiker 2026-12-18: `2b8b546`. |
| GATE 4 uitrol en live gecontroleerd | Open. Uitrol door de gebruiker. |

**Controle na de uitrol (door de gebruiker, voor GATE 4):**

1. Vijf productpagina's, NL en EN: titel hoogstens 60 tekens inclusief " | WonZo", description hoogstens 155 tekens, geen `&deg;`, en een ingekorte titel eindigt niet op een functiewoord.
2. `/bestaat-niet` en `/en/does-not-exist`: precies één titel en één description; status 404.
3. Een gids, NL en EN: Article-JSON-LD controleren in de Rich Results Test (lokaal niet gedaan).
4. Een productpagina met meerdere producten in de subcategorie: het blok "Meer in" staat er, de kop is een link, en een product zonder kandidaten heeft geen blok.
5. Een zoekadres met `?q=…`: eigen description en `noindex`.
6. Search Console, "Live URL testen" voor één product. Bots kregen eerder 403 van de CDN (D-39, punt 1); dat blijft bij de eigenaar.

---

## 8. Vervolgstappen

1. **Lead:** GATE 2 aan de gebruiker voorleggen.
2. **Lead:** de aanbeveling van de tester (§ 6, punt 10) beoordelen en beslissen of die in deze story of later komt.
3. **Lead:** vaststellen of `error.tsx` onder de bewakingstest valt (§ 6, punt 8). Gedaan door de lead (2026-12-18): niet nodig, zie § 6 punt 8.
4. **Lead:** vaststellen of de keuze van het prijsverschil (§ 6, punt 6) een besluit in `docs/DECISIONS.md` moet worden, met de woorden van de gebruiker.
5. **Bij de eerste echte catalogusronde:** meten van lange omschrijvingen, titelbotsingen (duplicatentelling over `metaTitle` op de hele catalogus), subcategorieën met meer dan 4 producten en het uitverkocht-pad (§ 6, punten 1 en 2).
6. **Bij een eigen gidsafbeelding:** een `image` toevoegen aan Article (S-2b).
7. **GATE 3:** commit en push pas na GO van de gebruiker.
8. **GATE 4:** uitrol door de gebruiker, daarna de controle uit § 7.
