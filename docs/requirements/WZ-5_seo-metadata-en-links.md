# WZ-5 — SEO: productmetadata, gids-markup, interne links en 404

Plan volgens `docs/WERKWIJZE.md`. Bron: `WZ-3_seo-onderzoek.md` (§ 3 en § 6),
analyse van de Analyst op `main` (`42144b7`, 2026-12-18). Komt ná WZ-4, op een
eigen branch.

## Doel

De code-punten uit het SEO-onderzoek bouwen waarvoor de eigenaar niets hoeft
te beslissen:
- productmetadata die heel en leesbaar is;
- `Article`-markup voor de koopgids;
- zijwaartse links tussen producten;
- één titel op de 404.

## Acceptatiecriteria

- [ ] **T-3 titel**
  - Een productnaam die met " | WonZo" langer is dan 60 tekens, verliest eerst maat- en materiaaltokens aan het einde (`53 x 3,5 x 73 cm` en dergelijke), en wordt daarna op een heel woord afgekapt.
  - Dat geldt alleen voor `<title>`, `og:title` en `twitter:title`. De `h1`, het adres, de canonical en `Product.name` in de JSON-LD houden de volledige (eigen) naam (D-07).
- [ ] **T-3 description**
  - Hoogstens 155 tekens, afgekapt op een zinseinde. Lukt dat niet, dan op een heel woord, en dan zonder "…" midden in een zin.
  - HTML-entiteiten worden eerst omgezet: `&deg;` wordt `°`. De oorzaak heeft de Analyst gevonden in de mock; voor BigBuy-data is het niet gemeten.
  - De eigen inleiding (D-07) gaat vóór de tekst van de leverancier, zoals nu.
- [ ] **S-2** De koopgids krijgt `Article`-JSON-LD:
  - `headline` is de `h1`;
  - `dateModified` is dezelfde waarde als de zichtbare "Bijgewerkt op" (`guide.updated`);
  - `datePublished` zie vraag 1;
  - `author` en `publisher` verwijzen naar de organisatie (`@id` `/#organization`);
  - `inLanguage` is de taal van de pagina;
  - geen sterren (D-12).
- [ ] **I-1** Onder het koopblok van een productpagina die te koop is, staat een `h2` "Meer in {subcategorie}" met hoogstens 4 kaarten:
  - uit dezelfde subcategorie, op voorraad, zonder het artikel zelf;
  - stabiel gesorteerd op het prijsverschil met dit artikel, met `id` als tie-break;
  - zonder kandidaten geen blok;
  - niet op de pagina "tijdelijk uitverkocht";
  - de keuze zit in een pure helper in `src/lib/catalog/`, zonder extra databasequery (de catalogus-cache);
  - geen woorden als "populair", geen nep-urgentie (D-35).
- [ ] **T-7** Op de 404 staan in de DOM, ook na hydratatie, precies één `<title>` ("Pagina niet gevonden | WonZo") en één `<meta name="description">`. De e2e-grens gaat van `<= 2` naar `=== 1`. Lukt dat niet zonder dat de titel van de startpagina terugkomt, dan blijft de omweg staan, met de reden in het rapport.
- [ ] **Uitbreiding (gebruiker, 2026-12-18), gevonden in de baseline:**
  - **T-8:** geen dubbele merknaam in de `<title>`: niet "Zo werkt WonZo | WonZo" (NL en EN).
  - **T-9:** de zoekpagina (met en zonder `q`) heeft een eigen meta description, niet die van de startpagina. Ze blijft `noindex`.
  - **T-10:** de description van elke categorie en subcategorie, ook met " — pagina N", is hoogstens 155 tekens. `/en/home/storage` heeft er nu 154 zonder die toevoeging.
- [ ] **Algemeen:**
  - de koppen zakken één niveau per keer (e2e);
  - axe heeft 0 overtredingen;
  - de JSON-LD van het product verandert niet, behalve als het bewust zo gepland is;
  - NL en EN hebben dezelfde sleutels.

## Analyse (samenvatting van de Analyst)

- **Titel:** de titel is `p.name` plus het template `%s | WonZo`. Er wordt niet afgekapt.
  - In de mock is 4/20 (NL) en 3/20 (EN) boven 60 tekens, met een maximum van 129.
- **Description:** `metaDescription` (`src/lib/seo.ts:60-67`) kapt af op een heel woord en zet "…" erachter.
  - Op een zinseinde afkappen gebeurt niet.
  - Entiteiten worden niet omgezet.
- **Gids:** de zichtbare datum bestaat al (`GuidePage.tsx:121-123`, `guide.updated`). Er is geen `datePublished`-veld.
- **Producten per subcategorie:** er is geen providerfunctie per subcategorie. `getCatalog(locale)` is per verzoek en per taal een cache-hit, dus filteren in het geheugen kost geen query.
  - In de mock heeft elke subcategorie 1 tot 3 producten. Het blok toont daar dus hoogstens 2 kaarten.
- **404:** `not-found.tsx` heeft zowel `generateMetadata` als een eigen `<title>` en `<meta>`. Die eigen tags waren een bewuste omweg (comment op regel 13-14): na hydratatie kwam anders de titel van de startpagina terug.

## Raakt (invarianten en regels)

- `.claude/rules/frontend.md` § SEO:
  - metadata op elke route;
  - JSON-LD gelijk aan de zichtbare tekst;
  - geen sterren;
  - één `h1`.
- D-07 (eigen naam en inleiding gaan voor), D-12 (geen sterren), D-35 (geen nep-urgentie), D-38 (gids), D-39 (`lastmod`, slugs onveranderd).
- `src/lib/` kent geen React: de helpers voor afkappen en voor gerelateerde producten zijn puur.
- Geen geld, orders, betalingen of database-schema.

## Besluit en afgewezen opties (met reden)

- **Afkappen alleen in de metadata**: de `h1` en `Product.name` blijven volledig. Zo zegt de markering hetzelfde als de pagina (frontend.md).
- **Prijsverschil als volgorde voor I-1** (keuze van de lead, `AANNAME` dat dit de klant helpt).
  - Verworpen: voorraad, want die verspringt elke 2 uur en de HTML dus ook.
  - Verworpen: alleen `id`, want dan staat er een willekeurig prijsniveau naast elkaar.
- **4 kaarten**, zoals in het onderzoek.
- **T-7 eerst proberen**: de omweg alleen weghalen als de e2e-test aantoont dat de titel na hydratatie goed blijft.
- **Niet in deze story:**
  - T-4, het boilerplatescript: het leest de catalogus uit de database via `.env`, dus de gebruiker draait het zelf, in een aparte stap;
  - G-1, de AI-bots (V-3);
  - T-8;
  - S-1 `handlingTime` (eigenaar);
  - nieuwe gidsen (V-1).

## Open vragen voor de gebruiker of de eigenaar

Beantwoord door de gebruiker (2026-12-18): `datePublished` en `dateModified` 2026-12-08; auteur de organisatie (WonZo).

## Implementatieplan

| Stap | Bestand | Wijziging |
|---|---|---|
| 1 | `src/lib/seo.ts` | `metaTitle(name)` (tokens strippen, op een woord afkappen); `metaDescription` afkappen op een zinseinde en entiteiten omzetten |
| 2 | `src/app/[lang]/product/[slug]/page.tsx` | `generateMetadata` gebruikt `metaTitle`; blok I-1 onder het koopblok (niet op het uitverkocht-pad) |
| 3 | `src/lib/catalog/related.ts` (nieuw) | `relatedProducts(catalog, product, n = 4)`: puur, stabiel |
| 4 | `src/lib/guides/index.ts`, `src/lib/structured-data.ts`, `GuidePage.tsx` | Optioneel veld `published` op `Guide`; `articleJsonLd` |
| 5 | `src/app/[lang]/not-found.tsx` | Eigen `<title>` en `<meta>` weg als de e2e-test dat toelaat |
| 6 | `messages/nl.json`, `messages/en.json` | `product.related` ("Meer in {sub}") |
| 7 | `tests/unit/seo.test.ts`, nieuw `tests/unit/related.test.ts`, `tests/unit/guides.test.ts` | Lengtes, naam met maat, omschrijving zonder punt, entiteiten; gerelateerde producten (zichzelf, uitverkocht, stabiliteit, leeg); `Article` |
| 8 | `tests/e2e/shop.spec.ts` | 404 precies één titel; blok "Meer in" op een productpagina; koppen per niveau |

## Componenten en routes

```mermaid
graph TD
  product[product/slug/page.tsx] --> seo[lib/seo.ts metaTitle, metaDescription]
  product --> related[lib/catalog/related.ts]
  product --> grid[ProductGrid.tsx]
  guide[GuidePage.tsx] --> sd[lib/structured-data.ts articleJsonLd]
  nf[lang/not-found.tsx]
```

## Risico's en rollback

- **Titels** veranderen in de zoekresultaten. Dat is bedoeld; adressen en canonicals blijven gelijk.
- **Een extra blok** maakt de productpagina zwaarder (4 kaarten, lazy-afbeeldingen).
- **T-7:** de titel van de startpagina kan op de 404 terugkomen. De e2e-test vangt dat.
- **Rollback:** de PR terugdraaien. Er zijn geen data en geen migraties.

## Testaanpak

- **Unit:** zoals in stap 7.
- **e2e:** zoals in stap 8, plus de bestaande suites en axe.
- **Live na de uitrol** (GATE 4): steekproef van 5 producten op titel en description, en de 404.

## Status gates

- [x] GATE 1 plan (GO gebruiker 2026-12-18)
- [ ] GATE 2 testresultaat
- [ ] GATE 3 commit en push
- [ ] GATE 4 uitrol (gebruiker) en live gecontroleerd
