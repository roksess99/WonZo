# WZ-5 — Testrapport

Plan: `docs/requirements/WZ-5_seo-metadata-en-links.md`. Dit bestand bevat nu alleen de **Baseline**; de secties voor de na-meting volgen na de bouw.

## Samenvatting

Baseline gemeten, nog geen codewijziging. Alle checks groen; de baselinewaarden per criterium staan hieronder.

## Omgeving en commit

- Branch `feature/wz-5-seo-metadata-en-links`, commit `32fcbc7` (main). Werkboom schoon, op `AGENTS.md` na (onbehandeld, geen onderdeel van WZ-5).
- Windows 11, Next.js 16.5.3, e2e-build in `.next-e2e` (de bouw van `pnpm test:e2e`, dus vers). Mock-catalogus, alle secrets en services leeg.
- Geen `pnpm build`, geen `.env` gelezen, geen verzoek naar wonzo.nl of de database.
- Pagina-metingen: de e2e-build van deze run, gestart met `next start --port 3100` en dezelfde lege omgeving als `playwright.config.ts`. De server is daarna gestopt.

## Baseline (GEMETEN 2026-12-18)

| Check | Resultaat |
|---|---|
| `pnpm lint` | geslaagd, 0 meldingen |
| `pnpm typecheck` | geslaagd |
| `pnpm test` (Vitest) | 35 bestanden, 439 tests, alle geslaagd |
| `node scripts/check-messages.mjs` | geslaagd, 643 sleutels in `nl.json` en `en.json` |
| `node scripts/validate-template.mjs` | geslaagd, 0 gebroken verwijzingen |
| `pnpm audit` | geen bekende kwetsbaarheden |
| `pnpm test:e2e` | 154 tests (mobile + desktop): 151 geslaagd, 0 mislukt, 3 overgeslagen |

Bestaande fouten: geen. Waarschuwing zonder gevolg: Vitest meldt dat `vitest.config.ts` ESM-syntaxis in een CommonJS-bestand heeft.

Niet gemeten: `pnpm build` (verboden); `next build --webpack` is wel gedraaid door `scripts/e2e-servers.mjs`.

## Acceptatiecriteria: baseline per criterium

### T-3 titel

Titel = productnaam + ` | WonZo`, nooit afgekapt. Lengte in tekens, inclusief het achtervoegsel.

Mock, NL en EN, 20 producten per taal:

- Boven 60 tekens: **NL 4 van 20, EN 3 van 20**.
- Maximum: **NL 133, EN 134**.
- De plan-analyse noemt 129 voor de naam alleen. Mijn 133 en 134 tellen het achtervoegsel mee en zijn lengtes in de ruwe HTML; `&amp;` telt daar als 5 tekens.

| Product | NL | EN |
|---|---|---|
| 1300107 canvas ... "Atelier"-collectie | 133 | 134 |
| 1300109 diep bord ... 21 cm 6 stuks | 61 | 65 |
| 1300118 houtskoolbarbecue | 63 | 59 (niet boven 60) |
| 1300122 trainingssysteem | 64 | 64 |

- `og:title` en `twitter:title` zijn alleen de naam, zonder ` | WonZo`. Op 1300107 NL: `Canvas DKD Home Decor Abstract 90 x 3,5 x 120 cm &amp; lijst — „Atelier” collectie met extra lange productnaam voor de opmaak`. Dat is dezelfde lengte als de h1, dus niet afgekapt.
- Sommige namen hebben een maat- of materiaaltoken aan het einde (`90 x 3,5 x 120 cm &amp; lijst ...`, `21 cm 6 stuks`). Dat is wat het plan wil strippen.
- De tests voor het afkappen kunnen dus de mockproducten 1300107, 1300109 en 1300122 gebruiken.

Overige pagina's, titel en description (lengte tussen haakjes):

| Pagina | Titel | Description |
|---|---|---|
| `/` | `WonZo — Slim spul voor thuis, tuin, sport en dieren` (51) | 130 |
| `/en` | `WonZo — Clever things for home, garden, sport and pets` (54) | 135 |
| `/wonen` | `Wonen \| WonZo` (13) | 144 |
| `/en/home` | `Home \| WonZo` (12) | 145 |
| `/wonen/opslag-en-organisatie` | `Opslag en organisatie \| WonZo` (29) | 142 |
| `/en/home/storage` | `Storage and organisation \| WonZo` (32) | 154 |
| `/gids/opbergen-en-organiseren` | `Opbergen en organiseren: koopgids kast en keuken \| WonZo` (56) | 132 |
| `/en/guide/storage-and-organising` | `Storage and organising: wardrobe and kitchen guide \| WonZo` (58) | 140, bevat `WonZo&#x27;s` |
| `/zoeken` en `/zoeken?q=schoenenorganizer` | `Zoeken \| WonZo` (14) | 130, die van de startpagina |
| `/en/search`, `/en/search?q=shoe` | `Search \| WonZo` (14) | 135, die van de startpagina |
| `/winkelwagen` | `Winkelwagen \| WonZo` (19) | 75 |
| `/en/cart` | `Cart \| WonZo` (12) | 72 |
| `/zo-werkt-wonzo` | `Zo werkt WonZo \| WonZo` (22) | 117 |
| `/en/how-wonzo-works` | `How WonZo works \| WonZo` (23) | 110 |

- `Zo werkt WonZo | WonZo` en `How WonZo works | WonZo` hebben de merknaam dubbel. Dat valt buiten WZ-5, maar het staat hier voor de volledigheid.
- Zoeken heeft op een zoekopdracht dezelfde description als de startpagina. Ook buiten WZ-5.
- De Engelse naam van `/en/home/storage` zit met 154 tegen de 155 aan; het plan raakt alleen productpagina's.

### T-3 description (productpagina's)

- Opbouw: `€ prijs · bezorgd in 3–6 werkdagen. <omschrijving>`.
- Alle 40 productpagina's (20 NL, 20 EN) zijn kort: **maximaal 122 tekens**. Geen enkele komt boven 155, dus het afkappen op een zinseinde is met de mock niet te zien. De tests moeten een lange omschrijving zelf aanleveren.
- Entiteiten: product **1300104** (slaapbank) toont letterlijk `...wasbaar op 30 &amp;deg;C.` in de HTML, NL en EN. In de browser staat dus `&deg;C`, niet `°C`. Dit is de fout die het plan noemt.
- Bron: `src/lib/catalog/fixtures/` regel 116, `descNl` en `descEn` met `30 &deg;C`.
- Naam met `°` (1300121 `Temperatuur 3 °C`) is wel goed; dat zit in de naam, niet in de omschrijving.
- Elders geen entiteit gevonden dan `&amp;` en `&#x27;`, wat gewone HTML-escaping is.

### S-2 koopgids

JSON-LD op `/gids/opbergen-en-organiseren` en `/en/guide/storage-and-organising`:

- `@type`: **BreadcrumbList** en **OnlineStore**.
- **Geen `Article`.**
- Zichtbare "Bijgewerkt op" bestaat al (`GuidePage.tsx`, `guide.updated`).
- Op de mock-catalogus staan alle drie de secties zonder tabel ("te weinig op voorraad om naast elkaar te zetten"). De h2's van de gids zijn dus anders dan live.

### I-1 gerelateerde producten

- Op alle 40 productpagina's: **geen** h2 "Meer in ..." / "More in ...". JSON-LD is `Product`, `BreadcrumbList`, `OnlineStore`.
- Mock: elke subcategorie heeft 1 tot 3 producten (uit de analyse). Het blok toont daar dus hoogstens 2 kaarten. Een subcategorie met één product moet geen blok geven.
- De bestaande test `the product page keeps its JSON-LD types` (`wz4.spec.ts:440`) bewaakt de types van het product.

### T-7 de 404

- Eerste HTML (zonder JavaScript): één `<title>` en één `<meta name="description">`.
  - NL `/bestaat-niet`: titel `Pagina niet gevonden | WonZo` (28), description 114.
  - EN `/en/does-not-exist`: `Page not found | WonZo` (22), description 103 en `doesn&#x27;t` (gewone escaping).
  - Status 404.
- **Na hydratatie, in de DOM** (Playwright, 2,5 s wachten):
  - NL: `head title` is `["Pagina niet gevonden", "WonZo — Slim spul voor thuis"]` en er zijn **2** `meta[name=description]`.
  - EN: `["Page not found", "WonZo — Clever things for home"]` en **2** description-tags.
  - `document.title` is de goede titel (`Pagina niet gevonden`, zonder ` | WonZo`), omdat de eigen tag in de body-boom het eerst staat.
- De omweg staat dus in de code (`src/app/[lang]/not-found.tsx`) en geeft in de DOM nu **2 titels en 2 descriptions**, met de titel van de startpagina als tweede. Het criterium (`=== 1`) is nu niet gehaald; dat is de verwachting van het plan.
- De huidige e2e-grens: `head title` count `<= 2` (`shop.spec.ts:89`).

## Bestaande e2e-tests die SEO-metadata controleren

- `tests/e2e/shop.spec.ts`
  - r. 76: "the 404 has its own title, in the language of the page (WZ-2 S-01)": titel verschilt van de startpagina, `head title` count `<= 2` (r. 89).
  - r. 96: "search, cart and checkout are noindex without canonical or language links (WZ-2 S-11)".
  - r. 107-120: canonical en `noindex` bij een categorie met een pagina voorbij de laatste.
  - r. 193-207: axe op zoeken, afrekenen, product en winkelwagen met product.
- `tests/e2e/pagination.spec.ts`: canonical per pagina (r. 24, 35, 62, 68) en `noindex`.
- `tests/e2e/wz4.spec.ts`
  - r. 94-96: gesorteerde variant is `noindex,follow` met de gewone canonical.
  - r. 250: tekst staat ook in de meta description.
  - r. 427: "SEO stays as it was (baseline WZ-4)": h1, canonical en robots per pad.
  - r. 440: "the product page keeps its JSON-LD types".
  - r. 465-486: axe op de gewijzigde pagina's, licht en donker, 375 en 1280.
  - r. 513: reflow bij een lang woord in de naam.
- Niets controleert nu de lengte van een `<title>`, de lengte of de entiteiten van een description, `Article`-JSON-LD of een "Meer in"-blok. Die tests komen er in stap 7 en 8 van het plan.
- Unit-tests: `tests/unit/seo.test.ts`, `guides.test.ts` en `wz2-seo.test.ts` bestaan; `tests/unit/related.test.ts` bestaat nog niet.

## Regressie

Nog niet van toepassing (baseline). Te herhalen na de bouw: de volledige e2e-suite, axe op product en gids, de JSON-LD-types van het product, en de koppen die één niveau per keer zakken.

## Conventiecheck

Nog niet van toepassing (nog geen codewijziging).

## Restgevallen en voorbehouden

- De mock heeft geen lange omschrijving (maximaal 122 tekens) en geen subcategorie met meer dan 3 producten. De grenzen van 155 tekens en de keuze van 4 kaarten zijn met de mock niet in de browser te zien; ze moeten in unit-tests of met een eigen fixture.
- Met BigBuy-data is niets gemeten (geen toegang, geen `.env`). Entiteiten in de echte omschrijvingen blijven een aanname.
- Een live meting op wonzo.nl hoort bij GATE 4.
- `pnpm test:db` is niet gedraaid (geen toestemming nodig voor WZ-5; geen databasewijziging).
- Opmerking over de meetmethode: tijdens de baseline heb ik per ongeluk geprobeerd alle `node.exe`-processen te stoppen; dat is geweigerd en niet uitgevoerd. Alleen de eigen server (op PID) is gestopt.
- Niet-WZ-5 bevindingen: dubbele merknaam op `Zo werkt WonZo | WonZo`; zoeken met een zoekopdracht heeft de description van de startpagina.

## SEO-check (specialist)

GEMETEN 2026-12-18, lokaal, werkboom van branch `feature/wz-5-seo-metadata-en-links` (ongecommit). Verse e2e-build (`node scripts/e2e-servers.mjs`, met dezelfde geblankeerde omgeving als `playwright.config.ts`, mock-catalogus), poort 3100 en 3101, met curl op de eerste HTML (geen JavaScript). Geen verzoek naar wonzo.nl, geen omgevingsbestand gelezen, geen applicatiecode gewijzigd. De twee servers zijn per PID gestopt (23872, 23672); poorten daarna vrij.
Bijkomstigheid: mijn eerste poging draaide het script zonder `NEXT_DIST_DIR` en schreef daardoor een mislukte bouw in `.next` (gitignored; mislukt op een ontbrekende `NEXT_PUBLIC_SITE_URL`). Geen bron- of configwijziging; `.next` wordt door een volgende `pnpm dev` of bouw vervangen.

### Meting per pagina (titel en description in tekens, na HTML-decodering)

| Pagina | Titel | Desc | Canonical | hreflang | Robots | JSON-LD |
|---|---|---|---|---|---|---|
| `/` | 51 | 130 | `/` | nl, en, x-default | index | WebSite, OnlineStore |
| `/en` | 54 | 135 | `/en` | idem | index | WebSite, OnlineStore |
| `/wonen` | 13 | 144 | `/wonen` | nl, en, x-default | index | BreadcrumbList, OnlineStore |
| `/wonen/opslag-en-organisatie` | 29 | 142 | zelf | idem | index | idem |
| `/gids/opbergen-en-organiseren` | 56 | 132 | zelf | idem | index | BreadcrumbList, **Article**, OnlineStore |
| `/en/guide/storage-and-organising` | 58 | 135 | zelf | idem | index | idem |
| product 1300107 NL / EN | 56 / 56 | 59 / 66 | zelf (EN: eigen EN-slug) | nl, en, x-default | index | Product, BreadcrumbList, OnlineStore |
| product 1300109 NL / EN | 51 / 54 | 82 / 81 | zelf | idem | index | idem |
| product 1300104 NL / EN | 60 / 49 | 111 / 114 | zelf | idem | index | idem |
| product 1300103 NL | 58 | 90 | zelf | idem | index | idem |
| `/zoeken?q=mand`, `/zoeken` | 14 | 122 | geen | geen | noindex | OnlineStore |
| `/zo-werkt-wonzo` | 14 ("Zo werkt WonZo") | 117 | zelf | idem | index | OnlineStore |
| `/en/how-wonzo-works` | 15 | 110 | zelf | idem | index | OnlineStore |
| `/bestaat-niet`, `/en/does-not-exist` (404) | 28 / 22 | 114 / 98 | geen | geen | noindex | geen |
| `/winkelwagen`, `/afrekenen` | 19 / 17 | 75 / 115 | geen | geen | noindex | OnlineStore (winkelwagen) |
| `/contact`, `/privacy`, `/algemene-voorwaarden`, `/retour`, `/herroepingsformulier`, `/beoordelingen`, `/en/privacy` | 15 tot 38 | 97 tot 142 | | | index | |
| `/bestelling/x`, `/beoordelen/x` | 21 / 31 | geen | | | noindex, nofollow | |

Overal precies één `<title>` en hooguit één description in de eerste HTML, ook op de 404's en op `/wonen/bestaat-niet` en `/product/bestaat-niet-999999999` (404, noindex). Productpagina's: `og:title` en `twitter:title` zijn de ingekorte naam zonder achtervoegsel; de h1 houdt de volledige naam ("... & lijst — „Atelier” collectie ..."). Geen `&deg;` meer op 1300104 (`30 °C`).
Paginering (poort 3101, scenario many): `?pagina=2` heeft eigen canonical, " — pagina 2" in de titel en een description van 154; `?pagina=3` en `?pagina=99` (voorbij het einde) zijn `noindex, follow` met canonical op `/wonen`; `?sort=price-asc` is `noindex, follow` met canonical op `/wonen`; onbekende parameters worden genegeerd. Gelijk aan het gedrag van WZ-2.

### Criteria

| Criterium | Oordeel |
|---|---|
| T-3 titel | Gehaald voor alle gemeten pagina's: maximaal 60 tekens inclusief ` | WonZo` (1300104 zit precies op 60), geen afkapping midden in een woord, maat- en telwoorden achteraan gestript, geen dubbele merknaam. |
| T-3 description | Gehaald met de mock: maximaal 155, `°C` correct. Afkappen op een zinseinde is alleen met de unit-tests te bewijzen (geen lange mockomschrijving). |
| S-2 Article | Aanwezig en syntactisch goed op NL en EN; zie S-2a tot S-2d. |
| I-1 "Meer in" | Gehaald; zie I-1a. |
| T-7 404 | Eerste HTML gehaald (1 titel, 1 description). Het DOM na hydratatie heb ik niet gemeten (geen browser gedraaid); dat dekt de nieuwe e2e-test in `shop.spec.ts` (r. 82 tot 100). Niet door mij bevestigd. |
| T-8 dubbele merknaam | Gehaald: "Zo werkt WonZo" (14) en "How WonZo works" (15); ook `/beoordelingen` heeft een absolute titel. |
| T-9 zoeken | Gehaald: eigen description (122), niet meer die van de startpagina; noindex, geen canonical. |
| T-10 vaste teksten | Gehaald: alle gemeten descriptions 59 tot 154. |

### Bevindingen

- **S-2a (moet, klein): `author` en `publisher` verwijzen alleen met `@id`.** Bewijs: `"author":{"@id":".../#organization"}` in een apart `<script>`, los van het OnlineStore-blok (`articleJsonLd` in `src/lib/structured-data.ts`). Google leest `author.name` en `author.url`; of een verwijzing over losse scripts heen wordt opgelost is een `AANNAME` (niet geverifieerd). Voorstel: `author` en `publisher` inline als `{"@type":"Organization","@id":...,"name":"WonZo","url":"<site>/"}`, of Article en OnlineStore in één `@graph`. Google (developers.google.com, geraadpleegd 2026-12-18): geen enkele Article-eigenschap is verplicht; Organization als author is toegestaan.
- **S-2b (kan): geen `image`.** Niet vereist, wel aanbevolen (crawlbaar; 16x9, 4x3, 1x1). Er is geen eigen gidsafbeelding; `og:image` is het vierkante merkteken (512 px). Voorstel: niets verzinnen; `image` toevoegen zodra de gids een eigen afbeelding heeft (bijvoorbeeld de eerste productfoto van de eerste sectie via `shareImageUrl`, 1200 px). Het merkteken als `image` meegeven voegt niets toe.
- **S-2c (kan): `og:type` is `website` op de gids.** `article` met `article:published_time` en `modified_time` past bij de markering. Geen effect op Google.
- **S-2d (goed): de overige velden kloppen.** `headline` (49 tekens) volgt de h1, `datePublished` en `dateModified` zijn datums zonder tijd en gelijk aan de zichtbare `<time dateTime="2026-12-08">Bijgewerkt op 8 december 2026</time>`; geen rating, geen review (D-12). `inLanguage` nl-NL en en-GB. Voor later: `dateModified` moet met de hand mee bij elke inhoudelijke wijziging van de gids.
- **I-1a (goed): "Meer in {sub}".** Eén `<a>` per kaart, in een `<h3>`, ankertekst is de volledige productnaam (beschrijvend), 2 kaarten bij de mock (maximaal 4 in de code), geen duplicaten, niet het product zelf, alleen op voorraad, volgorde deterministisch (prijsafstand, dan id). Staat na het koopblok; koppen zakken één niveau per keer. Een product alleen in zijn subcategorie (1300124) krijgt geen blok (door de e2e-test gedekt, door mij niet in de browser gezien).
- **I-1b (kan): de kop "Meer in Decoratie" is geen link.** Een link "Alle producten in Decoratie" onder het blok geeft de categoriepagina een extra interne link met een beschrijvend anker. Het kruimelpad doet dit al; aanvulling, geen eis.
- **I-1c (kan, linkequity): selectie op prijsnabijheid.** Met 4 per product en clustering op prijs krijgen producten met een uitschietende prijs weinig inkomende links. Live te meten: inkomende "Meer in"-links per product; pas als veel producten er 0 hebben iets mixen (bijvoorbeeld 3 dichtbij en 1 nieuwste). Nu niet bouwen.
- **T-3a (kan): ingekorte titels kunnen samenvallen.** Twee varianten die alleen in `6 stuks` en `4 stuks` verschillen krijgen na het strippen dezelfde `<title>`. Bij BigBuy-data op te sporen met een duplicatentelling over `metaTitle` op de hele catalogus. Geen blokkade: h1, URL en canonical blijven uniek.
- **T-7a (kan): verwijderde layout-default.** Alle 20 `page.tsx` onder `[lang]` hebben `generateMetadata` of `metadata`; ik mat 18 paginatypen en elk heeft precies één niet-lege titel, ook de 404's in `[category]`, `/product/..` en een onbekend pad. Rest-risico: (1) een nieuwe pagina zonder eigen metadata krijgt een lege titel (`title.default` is `""`) en geen description; (2) `error.tsx` (client-grens) heeft geen metadata. Voorstel: een unit-test die elk `page.tsx` onder `src/app/[lang]` op `generateMetadata` of `metadata` controleert. `/bestelling/[token]` en `/beoordelen/[token]` hebben nu geen description meer (voorheen die van de layout); het zijn noindex-pagina's, dus geen gevolg.
- **T-7b (niet geverifieerd): het DOM na hydratatie op de 404.** Zie de criteriumtabel; af te ronden met de e2e-test op deze bouw.
- **Overig (kan): `og:title` zonder merk.** Bewust (Google gebruikt `<title>`), geen actie.

Er is geen blokkerende bevinding.

### Regressie ten opzichte van de baseline

Geen regressies gevonden:
- Canonical en hreflang (nl, en, x-default) op alle indexeerbare pagina's gelijk aan het bekende gedrag; EN-productpagina's hebben een eigen EN-slug en het NL-pad onder `/en/product/` geeft 308.
- Noindex-regels (zoeken, winkelwagen, afrekenen, bestelling, beoordelen, 404, gefilterde en gesorteerde lijsten, pagina voorbij het einde) onveranderd; `?pagina=N` indexeerbaar met eigen canonical.
- `src/app/sitemap.ts`, `src/app/robots.ts`, `src/app/llms.txt/route.ts`, `src/proxy.ts` en `next.config.mjs` zijn in de werkboom niet gewijzigd (`git status`). Gemeten: robots.txt (`Allow: /`, `Disallow: /beheer`, `/api/`, sitemapregel) en llms.txt zoals voorheen; sitemap met 92 adressen, met beide gidsen, zonder zoeken, winkelwagen of `?pagina=`; 8 `lastmod`'s (de mock heeft ze alleen voor gids en juridische pagina's, conform D-39).
- De startpagina heeft nog steeds de eigen titel (51 en 54), niet de lege `default`.

### Niet gemeten en aannames

- Geen Rich Results Test of Search Console (lokaal niet mogelijk); de Article-validiteit is beoordeeld tegen de Google-documentatie.
- Echte BigBuy-data: lange omschrijvingen, entiteiten, titelbotsingen en inkomende "Meer in"-links zijn alleen met unit-tests en de mock bekeken.
- Live gedrag (CDN, 403 voor bots) valt buiten deze meting (GATE 4).

## Na-meting (GEMETEN 2026-12-18)

Werkboom van `feature/wz-5-seo-metadata-en-links`, ongecommit, na de review en de SEO-check. Verse e2e-bouw door `pnpm test:e2e` (mock, lege omgeving). Geen `pnpm build`, geen omgevingsbestand gelezen, geen verzoek naar wonzo.nl of de database. Eigen processen: alleen de door Playwright gestarte servers (ze stoppen zelf).

### Samenvatting: geslaagd

| Check | Baseline | Na | Verschil |
|---|---|---|---|
| `pnpm lint` | 0 meldingen | 0 meldingen | gelijk |
| `pnpm typecheck` | geslaagd | geslaagd | gelijk |
| `pnpm test` | 35 bestanden, 439 tests | 37 bestanden, **492 tests**, alle geslaagd | +2 bestanden, +53 tests |
| `pnpm test:e2e` | 154: 151 geslaagd, 3 overgeslagen | 166: **163 geslaagd, 0 mislukt, 3 overgeslagen** | +12 (6 nieuwe tests x 2 projecten) |
| `check-messages` | 643 sleutels | **645 sleutels** in nl en en | +2 (`product.related` en de link) |
| `validate-template` | geslaagd | geslaagd, 0 gebroken verwijzingen | gelijk |
| `pnpm audit` | schoon | schoon | gelijk |

De 3 overgeslagen tests zijn dezelfde als in de baseline. Vitest geeft dezelfde ESM-waarschuwing over `vitest.config.ts` als in de baseline.

### Acceptatiecriteria

| Criterium | Oordeel | Bewijs |
|---|---|---|
| T-3 titel | gehaald | e2e `a product title in the head stays within 60 characters with the site name`: producten 1300107, 1300109, 1300122 en EN 1300107 hebben een titel van hoogstens 60 tekens met ` \| WonZo`, `og:title` hoogstens 52, de h1 houdt de volledige naam (meer dan 100 tekens). Unit: `metaTitle` in `tests/unit/seo.test.ts`. |
| T-3 description | gehaald met de mock, voor de lange omschrijving alleen met unit-tests | e2e `a product description is whole...` (1300104: `30 °C`, geen entiteit, hoogstens 155). Zinseinde, woordgrens, entiteiten, `pagina 12` en `page 12` in `seo.test.ts`. **Niet gemeten:** echte, lange BigBuy-omschrijvingen (de mock heeft er maximaal 122 tekens). |
| S-2 Article | gehaald | e2e `the buying guide has Article markup...`, NL en EN: `headline` gelijk aan h1, `inLanguage`, `datePublished` en `dateModified` 2026-12-08 gelijk aan `<time datetime>`, `author` en `publisher` inline met `@type`, `@id`, `name` en `url`, geen rating, `og:type` article. Unit in `guides.test.ts`. |
| I-1 "Meer in" | gehaald | e2e `a product page links to the others of its subcategory...`: h2 "Meer in Opslag en organisatie" (EN "More in Storage and organisation"), 2 kaarten (hoogstens 4), niet het artikel zelf, na het koopblok, kop is een link naar `/wonen/opslag-en-organisatie`. e2e `a product alone in its subcategory has no block` (1300124). Unit `related.test.ts`. **Niet gemeten:** een subcategorie met meer dan 4 producten en de rangschikking op prijsverschil in de browser (mock: 1 tot 3 per subcategorie); alleen unit. Niet getest in de browser: het uitverkocht-pad (alleen code). |
| T-7 404 | gehaald | e2e `the 404 has its own title...`: in de eerste HTML en in de DOM na hydratatie (networkidle plus 2,5 s) precies 1 `head title` en 1 `head meta[name=description]`, NL "Pagina niet gevonden \| WonZo", EN "Page not found \| WonZo". De grens is `=== 1` (was `<= 2`). De omweg in `not-found.tsx` is weg. |
| T-8 | gehaald | e2e `every route has its own title...` (geen `\| WonZo \| WonZo`, 19 paden); unit in `seo.test.ts`. |
| T-9 | gehaald | `src/app/[lang]/zoeken/page.tsx` heeft een eigen description; e2e `search, cart and checkout are noindex...` blijft groen. |
| T-10 | gehaald | `listingMetadata` kapt de vaste tekst op 155; unit-tests, ook met " — pagina N". |
| Koppen één niveau per keer | gehaald | e2e I-1 en mijn eigen meting: niveaus `123322223`, geen sprong groter dan 1 omlaag. |
| axe 0 overtredingen | gehaald | bestaande axe-suites (166 e2e) groen; zie hieronder voor de productpagina met "Meer in". |
| JSON-LD product ongewijzigd | gehaald | e2e `the product page keeps its JSON-LD types` (wz4) groen. |
| NL en EN gelijke sleutels | gehaald | `check-messages`: 645 en 645. |

### Wijzigingen na de review en de SEO-check: aanwezig

- Geen eindigend functiewoord: `FUNCTION_WORDS` in `metaTitle`; unit `metaTitle never ends on a function word` (`seo.test.ts:260`).
- "Hoogstens 155 met pagina 12": unit op `seo.test.ts:283` (`pagina 12` en `page 12`).
- Geen decodering van controletekens en surrogaten: `decodeEntities` laat ze staan; unit `does not make control characters or surrogates` (`seo.test.ts:295`).
- T-7 precies 1 na hydratatie: e2e, zie boven.
- Article `author` en `publisher` inline: `articleJsonLd` in `structured-data.ts`, gedekt door de e2e.
- Bewakingstest page-metadata: `tests/unit/page-metadata.test.ts` bestaat, plus e2e `every route has its own title and description`.
- Link in de h2 van "Meer in": e2e (`heading.getByRole("link")` met `href` gelijk aan het kruimelpad).
- `og:type` article op de gids: e2e.

### Koppen en axe op een productpagina met "Meer in" (eigen meting, tijdelijke spec, daarna verwijderd)

Pad `/wonen/opslag-en-organisatie`, eerste product, h2 "Meer in ..." zichtbaar. Koppenvolgorde `1,2,3,3,2,2,2,2,3`; axe (wcag2a, 2aa, 21a, 21aa, 22aa) 0 overtredingen in alle vier: licht 375, licht 1280, donker 375, donker 1280. De bestaande axe-test in `wz4.spec.ts` kiest het eerste product van `/wonen` zonder te controleren of het blok daar staat; vandaar de aparte meting. Aanbeveling: die controle in de repo opnemen (een `expect` op de h2 in `wz4.spec.ts`), nu niet gedaan omdat ik geen testwijzigingen in de bestaande suites buiten de opdracht maak.

### Conventiecheck en git

- `git diff`: geen `console.log`, geen `any`, geen secrets of sleutelwaarden in de toegevoegde regels; geen omgevingsbestand in de wijzigingen. De nieuwe bestanden zijn niet in `git diff` (ongevolgd); ze bevatten geen sleutels (alleen de bron gelezen).
- `git status`: 17 gewijzigd (docs, messages, 6 bronbestanden in `src/app` en `src/components`, `src/lib/guides`, `seo.ts`, `structured-data.ts`, 3 tests) en ongevolgd: `AGENTS.md` (bekend, buiten de commit), `WZ-5_testrapport.md`, `src/lib/catalog/related.ts`, `tests/unit/page-metadata.test.ts`, `tests/unit/related.test.ts`. Niets onverwachts. De tijdelijke spec is verwijderd.
- Git meldt "LF will be replaced by CRLF" voor `src/app/[lang]/layout.tsx` (regeleinden, geen inhoud).

### Niet gemeten

- Echte BigBuy-data: lange omschrijvingen, entiteiten in echte teksten, titelbotsingen na afkappen, subcategorieën met veel producten en de selectie op prijsafstand.
- Rich Results Test en Search Console (lokaal niet mogelijk); live gedrag (GATE 4).
- `pnpm build` (verboden); de e2e-bouw gebruikt `next build --webpack` in `.next-e2e`.
