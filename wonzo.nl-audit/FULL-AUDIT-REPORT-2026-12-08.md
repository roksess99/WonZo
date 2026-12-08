# SEO-audit wonzo.nl — herhaling, 2026-12-08

**Aanleiding:** PR #29 (koopgids, technische SEO, eigen teksten en productnamen) staat live. Deze audit herhaalt die van 2026-11-27 (`FULL-AUDIT-REPORT.md`) met **dezelfde steekproef**, zodat het verschil te zien is.

**Methode:**
- De 114 adressen uit `raw/crawl.txt` zijn opnieuw opgehaald, plus de koopgids in NL en EN (116 in totaal), 1 per seconde, met een gewone browser-useragent.
- De cijfers per pagina staan in `raw/pages-2026-12-08.json`. De ruwe HTML staat niet in de repo.
- Daarnaast zijn gecontroleerd: `robots.txt`, de sitemap (alle 592 adressen), redirects, de behandeling van bots en de markering van een productpagina.

**Niet gemeten:**
- **Core Web Vitals.** De PageSpeed-API gaf opnieuw "quota exceeded" (zonder eigen sleutel). In Chrome was de FCP 9,2 s terwijl de DOM na 0,3 s klaar was. Dat is hetzelfde tekenartefact als op 27-11, dus onbruikbaar.
- Wat de echte Googlebot ziet (Search Console).
- Backlinks en posities.

**Type winkel:** e-commerce (dropship), alleen Nederland, NL en EN. Geen lokale winkel, dus geen lokale analyse.

De scores zijn de eigen checklist van deze audit, geen signaal van Google.

---

## Samenvatting

**SEO-gezondheid: 69/100** (was 62).

| Onderdeel | Gewicht | 27-11 | 08-12 | Wat veranderde |
|---|---|---|---|---|
| Technische SEO | 22 % | 72 | **80** | `www` stuurt door, `lastmod` in de sitemap, adressen ≤ 96 tekens, CSP (Report-Only) |
| Inhoud | 23 % | 45 | **52** | Tekst op de startpagina, keuzeadvies per categorie, koopgids live, contact uitgebreid. Productteksten nog van BigBuy |
| On-page | 20 % | 60 | **66** | Titel van de startpagina, description met prijs en levertijd. Productnamen nog lang |
| Schema | 10 % | 72 | **85** | BreadcrumbList, WebSite en ItemList erbij. Product compleet met verzending en retour |
| Performance | 10 % | 65 | 65 | Niet gemeten (`AANNAME`). Wel gemeten: TTFB 0,12 s, CLS 0, geen scripts van derden |
| AI-zoeken | 10 % | 65 | **70** | Koopgids en "Wat is WonZo?" zijn citeerbaar. `llms.txt` noemt de gids |
| Afbeeldingen | 5 % | 70 | **78** | `og:image` op elke pagina, alle foto's met alt, de eerste foto met `fetchpriority` |

**Wat het grootste verschil maakt, is nog steeds de inhoud van de productpagina's.** Die staan voor 540 van de 592 adressen in de sitemap. Het beheerscherm voor eigen namen en inleidingen staat live, maar is nog leeg: in de steekproef heeft geen enkel product een eigen naam of inleiding. De concepten staan klaar in `PRODUCTINLEIDINGEN-concept.md`.

### De 5 belangrijkste problemen

1. **Googlebot en bingbot krijgen 403 van de CDN** (onveranderd sinds 27-11; GPTBot krijgt 429). Of de echte Googlebot ook geweigerd wordt, kan alleen Search Console zeggen. Dit is het enige punt dat indexeren volledig kan blokkeren. (Kritiek tot het bevestigd is)
2. **Productpagina's: naam en tekst van BigBuy.** In 56 van de 56 productpagina's die bereikbaar waren:
   - is de omschrijving dezelfde tekst als bij elke andere BigBuy-winkel;
   - hebben 11 namen Zweedse woorden, dubbele aantallen of typfouten ("Platt tallrik", "Blommor", "Ziverachtig (5 pcs) (2 pcs)");
   - zijn 33 titels langer dan 60 tekens (de langste 119).

   (Hoog)
3. **Een uitverkocht product geeft 404.** Vijf adressen uit de steekproef van 27-11 bestaan niet meer, onder andere de geldkist 39391 en twee pull-upstations. Zodra de voorraad terug is, moet Google zo'n pagina opnieuw ontdekken en opbouwen. (Middel, keuze van de eigenaar)
4. **`/wonen` is 1,3 MB HTML met 226 producten op één pagina** (72 kB gezipt), en `/wonen/decoratie` is 0,76 MB. Er is geen paginering. Dit blijft onder de grens van 2 MB voor Googlebot, maar het is traag op mobiel en het laat de categorie vooral uit productnamen bestaan. (Middel, keuze van de eigenaar, al open sinds 27-11)
5. **IndexNow staat uit.** `/indexnow.txt` geeft 404, omdat `INDEXNOW_KEY` nog niet is ingesteld. Bing en Yandex horen dus niets van gewijzigde producten. (Laag, één instelling)

### 5 snelle winsten

1. Search Console: met "Live URL testen" de 403 uitsluiten, en de sitemap indienen. Daarna hetzelfde in Bing Webmaster Tools.
2. `INDEXNOW_KEY` instellen bij Hostinger (een willekeurige reeks van 32 tekens of meer).
3. De drie "Koffer"-artikelen en de 11 slechte namen uit de steekproef een eigen naam geven in `/beheer/productteksten`. De voorstellen staan in `PRODUCTINLEIDINGEN-concept.md`.
4. De 18 conceptinleidingen nalezen en invoeren.
5. De meta description van de categorieën verlengen. De hoofdcategorieën hebben er nu 44–65 tekens; Google vult dan vaak zelf aan.

---

## Technische SEO — 80/100

| Controle | 27-11 | 08-12 |
|---|---|---|
| `https://www.wonzo.nl/` | 200, een tweede host | **308 → `https://wonzo.nl/`** |
| `http://www.wonzo.nl/` | — | 301 → `https://www.wonzo.nl/` → 308. Twee stappen; de eerste zet de CDN (D-39, eigenaar) |
| `/nl/…`, afsluitende `/` | 308 | 308, één stap |
| Statuscodes in de steekproef | — | 110 × 200, 5 × 404 (verdwenen producten), 1 × 404 (bewuste test) |
| Oude, lange productadressen | — | 20 van de 56 sturen met één 308 naar het korte adres; geen ketens |
| Langste adres in de sitemap | 116 tekens | **96** (geen boven de 100) |
| Sitemap | 634 adressen, geen `lastmod` | 592 adressen, **548 met `lastmod`**, hreflang per adres (1 776 alternatieven) |
| `robots.txt` | goed | goed (`/beheer` en `/api/` dicht, sitemap genoemd) |
| Canonical | elke pagina | elke pagina, ook na de redirect naar het korte adres |
| hreflang nl / en / x-default | elke pagina | elke pagina |
| `noindex` | zoeken, winkelwagen | zoeken, winkelwagen, 404 |
| Beveiligingsheaders | HSTS, nosniff, frame-ancestors, referrer, permissions | dezelfde, **plus `Content-Security-Policy-Report-Only` met een nonce** |
| Rendering | serverrendering | serverrendering; de inhoud staat in de HTML |
| Antwoordtijd (HTML) | ~0,12 s | gemiddeld 0,13 s, hoogstens 0,41 s |
| Bots | Googlebot 403, bingbot 403, GPTBot 429 | **onveranderd**; OAI-SearchBot, ClaudeBot en PerplexityBot 200 |
| IndexNow | — | code live, sleutel niet ingesteld (`/indexnow.txt` 404) |

**Over `lastmod`.** Alle 540 producten hebben dezelfde datum: 2026-12-07. De code is nagelopen, en `updated_at` verandert alleen als een waarde echt anders wordt. Er moet die dag dus voor elk product iets zichtbaars veranderd zijn, waarschijnlijk de prijs (een nieuwe regel in `price_history`). Dat is `AANNAME`, want de live database is niet bekeken. Kijk het over een week opnieuw na. Blijven alle data gelijk terwijl er niets verandert, dan klopt er iets niet. Een `lastmod` die niet klopt, leert Google het veld te negeren.

**Slugs die op een rare plek ophouden.** Na het inkorten tot 60 tekens eindigen sommige adressen midden in een maat: `…-40-x-245517`, `…-35-x-35-x-32-cm-2-1121929`. Dat is cosmetisch (Laag). Een eigen naam lost het per product op.

## Inhoud — 52/100

| Pagina | Woorden 27-11 → 08-12 | Lopende tekst 08-12 | Oordeel |
|---|---|---|---|
| Startpagina NL / EN | 262 → 360 / 381 | 137 / 145 (was 23) | Zegt nu wat WonZo is, voor wie, en hoe het werkt |
| Koopgids NL / EN | — → 1 347 / 1 427 | 377 / 392 | De enige pagina met echt eigen advies |
| Hoofdcategorieën | — | 113–172 | Eigen keuzeadvies per categorie |
| Contact | 39 → 125 | 35 | Ordernummer, links, zelf regelen. Nog geen antwoordtijd |
| Beoordelingen | 27 → 92 | 77 | Uitleg dat WonZo nieuw is en hoe beoordelingen werken |
| Productpagina's (56) | 299 → 240 | gemiddeld 91 | **Geen eigen tekst**; omschrijving en naam van BigBuy, soms "u", soms "je" |

E-E-A-T:

| Factor | Score | Signalen |
|---|---|---|
| Ervaring | 6/20 | De koopgids is eigen advies. Geen eigen foto's of gebruikservaring |
| Deskundigheid | 11/25 | Keuzeadvies per categorie en de gids. Productpagina's alleen tekst van de leverancier |
| Autoriteit | 5/25 | Nog geen beoordelingen. Vermeldingen elders niet gemeten |
| Betrouwbaarheid | 24/30 | KvK, btw-nummer, adres, voorwaarden, retour, bedragen vóór de knop. Contact is beter. Nog geen beoordelingen en geen antwoordtijd |

## On-page — 66/100

- **Titels:** de startpagina heeft er nu een van 51 tekens (was 28). Bij producten zijn 33 van de 56 titels langer dan 60 tekens, met de leveranciersnaam erin. Twee titels komen dubbel voor ("Contact | WonZo", "Barbecue | WonZo"), maar dat is NL tegenover EN met hetzelfde woord, en hreflang lost dat op.
- **Descriptions:** elk product begint nu met prijs en levertijd ("€ 9,00 · bezorgd in 3–6 werkdagen."). De rest is de eerste zin van BigBuy. Hoofdcategorieën hebben 44–65 tekens, wat kort is. Nergens ontbreekt er een.
- **Koppen:** precies één h1 op elke pagina.
- **Interne links:** de gids wordt gelinkt vanuit de voettekst, de startpagina, Wonen, Opslag en de productpagina's daaruit.

## Schema — 85/100

| Type | Waar | Opmerking |
|---|---|---|
| OnlineStore (met adres, KvK, btw) | elke pagina | goed |
| WebSite | startpagina | goed |
| BreadcrumbList | 92 van de 110 pagina's | product, categorie en gids |
| Product + Offer | elke productpagina | prijs, `InStock`, `NewCondition`, GTIN, merk, foto's, `shippingDetails`, `hasMerchantReturnPolicy` |
| ItemList | koopgids | per sectie |

Ontbreekt nog: `handlingTime` in de verzendmarkering (vraagt een splitsing in het datacontract, zie 27-11). Bewust geen `AggregateRating` (D-12).

## Performance — 65/100 (niet gemeten)

Wel gemeten in Chrome (startpagina):
- TTFB 121 ms;
- DOM klaar na 306 ms, load na 944 ms;
- CLS 0;
- 54 verzoeken, allemaal van wonzo.nl, dus geen scripts van derden;
- 17 kB HTML over de lijn.

LCP en INP zijn niet gemeten. De zwaarste pagina's zijn `/wonen` en `/en/home` (1,3 MB HTML, 228 foto's, waarvan 222 lazy), met daarna `/wonen/decoratie` (0,76 MB).

## Afbeeldingen — 78/100

- Er ontbreekt nergens een alt-attribuut. Lege alt staat bij decoratieve beelden.
- Op elke pagina staat een `og:image`: het merkteken, of op een productpagina de eerste foto via het eigen domein.
- De eerste foto's laden eager met `fetchpriority="high"`, de rest lazy.

## AI-zoeken — 70/100

- `llms.txt` (2,3 kB) noemt de koopgids.
- OAI-SearchBot, ClaudeBot en PerplexityBot krijgen 200. GPTBot krijgt 429; dat raakt alleen training, niet ChatGPT Search.
- Te citeren zijn nu de koopgids, "Wat is WonZo?" en "Zo werkt WonZo" (vragen als koppen, met vaste bedragen).

---

## Vergelijking met het actieplan van 27-11

| # | Punt | Stand 08-12, live gemeten |
|---|---|---|
| 1 | Googlebot-toegang in Search Console | **Open**: de eigenaar moet inloggen |
| 2 | `www` → hoofddomein | **Gedaan** (308). `http://www` neemt 2 stappen (CDN) |
| 3 | Productnamen | **Gebouwd**, nog niet ingevuld |
| 4 | Description met prijs en levertijd | **Gedaan** |
| 5 | Batterij-artikelen | **Open**: daarbij hondenriem 992657 en geldkist 39391 (die laatste is nu weg) |
| 6 | `og:image` | **Gedaan** |
| 7 | BreadcrumbList, WebSite | **Gedaan** |
| 8 | Tekst per categorie | **Gedaan** |
| 9 | Pagineren | **Open**: keuze van de eigenaar |
| 10 | Eigen productinleiding | **Gebouwd**, nog niet ingevuld |
| 11 | `lastmod` | **Gedaan**. Alle data zijn gelijk; over een week opnieuw nakijken |
| 12 | 404-pagina | **Open**: de titel is die van de startpagina, `<html>` zonder `lang` |
| 14 | `fetchpriority` | **Gedaan** |
| 15 | `handlingTime` | **Open** (datacontract) |
