# SEO-audit wonzo.nl

**Datum:** 2026-11-27
**Methode:** de live site opgehaald met curl vanaf de machine van de eigenaar (1 verzoek per seconde): `robots.txt`, `sitemap.xml`, `llms.txt`, alle 50 niet-productpagina's uit de sitemap (NL en EN), een steekproef van 61 productpagina's (49 NL, 12 EN, van 584) en drie controlepagina's (404, zoeken, winkelwagen). Ruwe HTML in `raw/pages/`, de cijfers per pagina in `raw/pages.json`.
**Niet gemeten:** Core Web Vitals. De PageSpeed-API gaf "quota exceeded" en een meting in de browser liep in een tabblad op de achtergrond (FCP 8,2 s terwijl de DOM na 0,29 s klaar was, dus onbruikbaar). Ook niet gemeten: wat de echte Googlebot ziet (Search Console), backlinks en posities in Google. Daarvoor waren geen gegevens of sleutels beschikbaar.
**Type winkel:** e-commerce (dropship, wonen/tuin/sport/dieren), alleen Nederland, NL en EN.

---

## Samenvatting

**SEO-gezondheid: 62/100.** Dit is een eigen checklistscore, geen voorspelling van posities. Performance (10 %) is geschat, niet gemeten.

| Onderdeel | Gewicht | Score |
|---|---|---|
| Technische SEO | 22 % | 72 |
| Inhoud | 23 % | 45 |
| On-page | 20 % | 60 |
| Schema | 10 % | 72 |
| Performance | 10 % | 65 (`AANNAME`, niet gemeten) |
| AI-zoeken | 10 % | 65 |
| Afbeeldingen | 5 % | 70 |

De techniek staat goed: serverrendering, een eigen canonical per pagina, hreflang NL/EN/x-default (ook in de sitemap), een echte 404, `noindex` op zoeken en winkelwagen, een sitemap met 634 adressen, en Product-markering met prijs, voorraad, verzendkosten en retourbeleid. **De zwakke plek is de inhoud.** De productteksten en -namen komen ongewijzigd van BigBuy. Dezelfde tekst staat dus bij elke andere BigBuy-winkel, en een deel van de namen is Zweeds of rommelig.

### De 5 belangrijkste problemen

1. **Productteksten zijn letterlijk die van de leverancier** (alle 61 gecontroleerde productpagina's). Google ziet dan honderden winkels met dezelfde tekst. Een nieuwe site zonder autoriteit verliest dat van de oudere. (Hoog)
2. **Productnamen zijn ruwe leveranciersnamen**: Zweeds ("Platt tallrik", "Blommor"), dubbele aantallen ("(5 pcs) (2 pcs)"), typfouten ("Ziverachtig"). De naam wordt titel, H1, URL en alt-tekst. 36 van de 61 titels zijn langer dan 60 tekens, de langste 119. (Hoog)
3. **`www.wonzo.nl` geeft 200 in plaats van een doorverwijzing.** De canonical wijst wel naar `https://wonzo.nl`, dus het risico is beperkt. Wel een tweede host met dezelfde inhoud. (Middel)
4. **Categoriepagina's hebben geen eigen tekst, en subcategorieën dezelfde beschrijving als hun hoofdcategorie.** Alle vier de subcategorieën van Wonen delen de description van `/wonen`, en zo ook de andere groepen. (Middel)
5. **Bots met een bot-useragent krijgen 403 of 429 van de CDN van Hostinger** (Googlebot en bingbot 403, GPTBot 429; ClaudeBot en PerplexityBot 200). Waarschijnlijk worden alleen nagemaakte bots geweigerd, maar dat is niet bevestigd. Search Console moet het uitwijzen (zie ook `GEO-ANALYSIS.md` § 3). (Hoog tot dat bevestigd is)

### 5 snelle winsten

1. `www.wonzo.nl` met een 301 doorsturen naar `https://wonzo.nl` (instelling bij Hostinger).
2. Een `og:image` voor de hele site (het logo of een merkbeeld), en per product de eerste foto. Nu ontbreekt hij op elke pagina, dus elke gedeelde link heeft geen plaatje.
3. `BreadcrumbList`-markering bij het kruimelpad dat er al is (product en categorie).
4. Een eigen meta description per subcategorie (één regel in `messages/`).
5. `<lastmod>` in de sitemap voor producten (de catalogus kent al een datum per artikel).

---

## Technische SEO: 72

**Wat werkt**
- Alle 113 bestaande pagina's geven 200, de serverrespons duurt 0,10 tot 0,41 s (`x-hcdn-upstream-rt` 0,04 s). `/WONEN` en een onbekend adres geven een echte 404 met `noindex`.
- `http://` → 301 naar `https://`. Een `/`-achtervoegsel en `/nl/…` → 308 naar het juiste adres.
- Canonical naar zichzelf op elke pagina. Parameters (`/wonen?sort=price-asc`) hebben de canonical zonder parameter.
- hreflang `nl`, `en` en `x-default` op elke pagina en in de sitemap, wederkerig.
- `robots.txt` sluit `/beheer` en `/api/` uit en noemt de sitemap. `/zoeken` en `/winkelwagen` hebben `noindex`.
- Beveiligingsheaders: HSTS, nosniff, `X-Frame-Options: DENY`, referrer-policy, permissions-policy.
- De HTML wordt niet door de CDN bewaard (`cache-control: private, no-store`, `x-hcdn-cache-status: DYNAMIC`). Dat is bewust, na commit `14fba3b`.

**Bevindingen**

| Ernst | Bevinding | Bewijs | Oplossing |
|---|---|---|---|
| Hoog (tot bevestigd) | Bot-useragents krijgen 403/429 | `curl -A "Googlebot/2.1"` → 403, bingbot 403, GPTBot 429, ClaudeBot 200 | In Search Console met URL-inspectie "Live URL testen". Krijgt Google ook een 403, dan de botbescherming van Hostinger aanpassen. Bing Webmaster Tools idem |
| Middel | `www.wonzo.nl` geeft 200 met dezelfde pagina | HTTP/2 200, canonical `https://wonzo.nl` | 301 naar het hoofddomein bij Hostinger, of in `src/proxy.ts` op de host |
| Middel | Categoriepagina's zetten alle producten op één pagina | `/wonen`: 239 afbeeldingen, 1,36 MB HTML, 4.755 woorden; `/wonen/decoratie` 767 kB | Pagineren (bijv. 48 per pagina, met crawlbare `?pagina=2`-links en een eigen canonical per pagina). Of de hoofdcategorie een selectie laten tonen met links naar de subcategorieën |
| Laag | Geen `<lastmod>` in de sitemap | 0 van 634 | Datum van de laatste wijziging per artikel meegeven |
| Laag | 404-pagina zonder `lang` en met de titel van de startpagina | `/bestaat-niet-xyz`: titel "WonZo — Slim spul voor thuis" | Eigen titel ("Pagina niet gevonden \| WonZo") en `lang="nl"` |
| Info | Hostinger zet een tweede CSP-header (`upgrade-insecure-requests`) | headers van `/` | Bekend (D-06), geen SEO-gevolg |

## Inhoud: 45

**Wat werkt**
- Sterke vertrouwenssignalen: KvK, btw-nummer, adres en e-mail op elke pagina en in de markering; algemene voorwaarden, privacy, herroepingsformulier en "Zo werkt WonZo" in NL en EN (800 tot 870 woorden voor de juridische teksten).
- Levertijd als bereik, verzendkosten en retourbeleid staan open en bloot.

**Bevindingen**

| Ernst | Bevinding | Bewijs | Oplossing |
|---|---|---|---|
| Hoog | Productteksten letterlijk van BigBuy | bijv. de geldkist: "Als u gepassioneerd bent over de wereld van de gadgets, dan biedt InnovaGoods u…" | Begin bij de producten die het meest verkopen of de diepste voorraad hebben (vooral InnovaGoods): een eigen korte inleiding van 2 tot 4 zinnen boven de leverancierstekst, in de eigen toon van `docs/BRAND.md`. Dat vraagt een eigen tekstveld per artikel (schema, beheer). Dat is een keuze voor de eigenaar |
| Hoog | Ruwe en deels anderstalige productnamen | "Platt tallrik Luminarc…", "Muurklok … Blommor … Ziverachtig (5 pcs) (2 pcs) (35 x 5 x 35 cm)" | Een opgeschoonde weergavenaam: de afmetingen en "(n pcs)" uit de titel naar de eigenschappen, een maximale lengte, en een lijst voor de eigenaar met namen die niet Nederlands zijn (bekend sinds D-31: "Trädgårdsstol") |
| Middel | Categorieën zonder eigen tekst | mediaan 353 woorden, bijna alleen productnamen | 60 tot 120 woorden per categorie: waar het over gaat, waar je op let, de verzendregel voor grote artikelen. Onder de productlijst, zodat de producten bovenaan blijven |
| Middel | Beoordelingspagina's dun | `/beoordelingen` 87 woorden | Vanzelf beter als er beoordelingen zijn (D-12). Tot dan prima, maar geen sterren in de markering (zo gebouwd) |
| Laag | Startpagina 262 woorden | `/` | Een korte alinea over wat WonZo is, de verzendregel en de levertijd. Komt ook ten goede aan AI-zoeken |

## On-page: 60

| Ernst | Bevinding | Bewijs | Oplossing |
|---|---|---|---|
| Hoog | Producttitels te lang | 36/61 > 60 tekens, mediaan 63, maximaal 119 | Volgt uit de opgeschoonde naam hierboven. Daarna `{naam} \| WonZo` afkappen op een woordgrens |
| Middel | Meta descriptions van producten te lang | 30/61 > 160 tekens (tot 399) | Afkappen op ongeveer 155 tekens op een woordgrens, en beginnen met prijs en levertijd ("€ 11,89 · 3 tot 6 werkdagen · …") |
| Middel | Subcategorieën met de description van de hoofdcategorie | bijv. `/wonen/meubels` = `/wonen` | Eigen tekst per subcategorie in `messages/` |
| — | ~~Lege H2 op de productpagina~~ | Meetfout: de kop begint met een icoon | — |
| Info | Eén H1 per pagina | 113/113 | — |

## Schema: 72

**Aanwezig:** `OnlineStore` met `@id`, KvK, btw-nummer, adres en logo op elke pagina. `Product` op elke productpagina met `sku`, `gtin13`, `brand`, `image`, en een `Offer` met prijs, `InStock`, `NewCondition`, verzendkosten (ook de eigen kosten van een groot artikel: € 309,86 bij een kast van € 968,33), levertijd en een retourbeleid van 14 dagen. Alle blokken zijn geldige JSON.

| Ernst | Bevinding | Oplossing |
|---|---|---|
| Middel | Geen `BreadcrumbList`, terwijl er wel een kruimelpad staat | Toevoegen op product- en categoriepagina's |
| Laag | Geen `WebSite` (met `inLanguage`) | Eén blok op de startpagina |
| Laag | `MerchantReturnPolicy` zonder `returnFees` | Pas invullen als vaststaat wie de retourzending betaalt (D-09, vraag 24 bij BigBuy). Nu niet raden |
| Laag | `deliveryTime` zonder `handlingTime` | Verwerkingstijd en transport apart opgeven (beide `AANNAME` in `src/lib/catalog/delivery.ts`, D-13) |
| Info | `image` wijst naar `cdnbigbuy.com` | Mag, maar de foto's lopen al via het eigen domein (D-31). Overweeg de eigen `/_next/image`-adressen |

## Performance: niet gemeten

Geschatte score 65 (`AANNAME`). Wat wel vaststaat:
- Snelle server: TTFB 0,10 tot 0,41 s via curl, layout shift 0,000 in de browser (startpagina).
- Zware categoriepagina's: `/wonen` 1,36 MB HTML (ongecomprimeerd) met 239 productfoto's. Pagineren helpt hier ook.
- De eerste productfoto op een categoriepagina laadt niet lui (goed), maar heeft geen `fetchpriority="high"` (`priority` in `next/image`).
- **Meten:** PageSpeed Insights met een eigen API-sleutel, of Search Console › Core Web Vitals zodra er verkeer is.

## Afbeeldingen: 70

- Elke `<img>` heeft een `alt`. Productfoto's hebben de productnaam, decoratieve afbeeldingen `alt=""`. Dat is goed.
- Responsive via `next/image` (`srcset` 256–3840 px, `sizes`). Alles buiten het eerste beeld laadt lui.
- **Geen `og:image` op enige pagina** en `twitter:card` is `summary`. Gedeelde links hebben dus geen beeld. Oplossing: een merkbeeld van 1200×630 voor de site, en de eerste productfoto op productpagina's met `summary_large_image`. (Middel)
- De alt-tekst erft de rommelige leveranciersnaam (zie On-page).
- `sharp` op de server is nog niet gemeten (D-31, glibc).

## AI-zoeken: 65

- `llms.txt` is er, met de pagina's en categorieën in NL en EN, de verzendregel en de bedrijfsgegevens. `robots.txt` laat alle crawlers toe. Alles wordt op de server gerenderd. De markering bevat de feiten (KvK, adres, prijs, levertijd, retour).
- Zwak: dezelfde leverancierstekst als elders (een AI-antwoord citeert eerder de oudere bron), weinig zelfstandige zinnen die een vraag beantwoorden ("Hoe hoog zijn de verzendkosten bij WonZo?"), en de toegang voor bots is niet bevestigd (Technisch). Uitgebreider: `GEO-ANALYSIS.md` (2026-11-21).

---

## Buiten SEO, wel gezien (gemeld, niet aangepast)

**Artikelen met een batterij staan in de winkel**, terwijl D-36 "alles met een batterij" uitsluit:
- `/product/digitale-geldkist-savny-innovagoods-39391`: "Aantal batterijen: 2, Type batterij: AA"
- `/product/muurklok-dkd-home-decor-blommor-…-220977`: "Batterijen: 1, AA"

De selectieregel (`src/lib/catalog/legal-class.ts:36-40`) kijkt alleen naar de **naam**, zoals D-02 regel 3 zegt ("geen elektrisch kenmerk of batterij in de naam"). D-36 gaat breder. Dat is een conflict tussen twee beslissingen. Voorleggen aan de eigenaar: ook de eigenschappen controleren (bijvoorbeeld een veld "Batterijen" of "Aantal batterijen"), of D-36 lezen als "batterij in de naam". Hoeveel artikelen het raakt, is niet gemeten (2 in een steekproef van 61).

Ook gezien: een kast met € 309,86 verzendkosten op € 968,33. Dat volgt uit D-13, maar het is een conversievraag voor de eigenaar.

---

## Wat deze audit niet zegt

- Of Google de site al geïndexeerd heeft, en voor welke zoekwoorden (Search Console nodig).
- Echte laadtijden van bezoekers (CrUX of Search Console nodig).
- Backlinks en autoriteit (geen bron beschikbaar).
- De 12 EN-productpagina's zijn een kleine steekproef. De bevindingen over naam en tekst gelden daar ook (zelfde bron).
