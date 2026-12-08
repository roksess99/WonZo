# Technische SEO-audit wonzo.nl — 2026-12-08

**Methode:** de live site met curl en openssl vanaf de machine van de eigenaar, 1 verzoek per seconde. Gemeten: `robots.txt`, `sitemap.xml` (592 adressen), doorverwijzingen, het TLS-certificaat, de headers van de startpagina, de NL- en EN-startpagina, een productpagina, de 404-pagina, de pagina's met `noindex`, botverkeer per user-agent en de lengte van de URL's.
**Niet gemeten:**
- **Core Web Vitals.** De PageSpeed-API gaf HTTP 429 ("Queries per day" op de gedeelde sleutel).
- **Mobiele weergave in een browser.**
- **Wat de echte Googlebot ziet.** Dat kan alleen in Search Console.

De scripts uit de skill waren niet beschikbaar (alleen de beschrijvingen staan in `.claude/skills`).
**Vergeleken met** `FULL-AUDIT-REPORT.md` (2026-11-27).

## Technische score: 74/100

De score is het gemiddelde over de **7 gemeten** onderdelen. Mobiel en Core Web Vitals tellen niet mee, want die zijn niet gemeten.

| Onderdeel | Status | Score | Gemeten checks |
|---|---|---|---|
| Crawlbaarheid | waarschuwing | 70 | robots ✓, sitemap ✓, `noindex` bewust ✓, klikdiepte ✓ · bot-UA's 403 ✗ · geen `lastmod` ✗ |
| Indexeerbaarheid | geslaagd | 95 | canonical naar zichzelf ✓, `www` → 308 ✓ (opgelost sinds 27-11), hreflang nl/en/x-default ✓, echte 404 ✓, oude slug → 308 ✓ |
| Beveiliging | geslaagd | 85 | https 301 ✓, certificaat Let's Encrypt tot 2027-03-03, met `www` ✓, HSTS ✓, nosniff ✓, XFO ✓, referrer ✓, permissions ✓, COOP ✓, geen `X-Powered-By` ✓ · CSP alleen `frame-ancestors` en `upgrade-insecure-requests` ⚠ |
| URL-structuur | waarschuwing | 75 | leesbaar en met koppeltekens ✓, slash aan het eind → 308 ✓, `/nl/…` → 308 ✓ · 157 van 592 URL's langer dan 100 tekens ⚠ · `http://www` neemt 2 stappen ⚠ |
| Mobiel | niet gemeten | — | viewport-meta ✓ en `lang` per taal ✓ (in de HTML); de weergave zelf is niet bekeken |
| Core Web Vitals | niet gemeten | — | PageSpeed-quotum op |
| Gestructureerde data | geslaagd | 95 | Product, Offer, OfferShippingDetails, MerchantReturnPolicy en BreadcrumbList in de eerste HTML ✓; niet door Google's eigen test gehaald |
| JS-rendering | geslaagd | 100 | serverrendering: h1, prijs, canonical, robots en JSON-LD staan in de ruwe HTML ✓ |
| IndexNow | ontbreekt | 0 | niet in de code |

## Kritiek (direct oplossen)

**1. Googlebot-, Googlebot-smartphone- en bingbot-user-agents krijgen 403 van de CDN van Hostinger.** Bewijs: `/wonen` geeft 403 met de UA van Googlebot desktop en smartphone en van bingbot, en 429 met GPTBot. OAI-SearchBot, ClaudeBot, Claude-SearchBot en PerplexityBot krijgen 200.
- Hetzelfde als op 27-11, dus nog niet opgelost.
- Waarschijnlijk weigert de CDN alleen *nagemaakte* bots: een echte Googlebot is te herkennen aan zijn IP-adres, en dit verzoek kwam van een gewone lijn. Dat is **niet bevestigd**.
- Is het wél echt, dan komt de site niet in Google of Bing.
- **Actie:** Search Console → URL-inspectie → "Live URL testen" op `/` en een productpagina. Doe hetzelfde in Bing Webmaster Tools. Geeft Google ook 403, pas dan de botbescherming in hPanel aan (CDN → beveiliging).

## Hoog (binnen een week)

**2. Geen CSP voor scripts.** De headers bevatten alleen `frame-ancestors 'none'` en `upgrade-insecure-requests`. Dit is een beveiligingspunt en geen rankingfactor; het staat al open bij D-00 en D-06 en in `beveiliging.md` § Headers en CSP.

## Middel (binnen een maand)

**3. Geen `<lastmod>` in de sitemap.** De catalogus kent een datum per artikel. Met `lastmod` ziet een zoekmachine welke producten veranderd zijn. Dit stond ook al in de audit van 27-11.

**4. 157 van de 592 URL's zijn langer dan 100 tekens** (de langste 116, de mediaan 87). Ze komen uit de productnamen van BigBuy. Dit los je op met kortere namen (audit 27-11, probleem 2), niet met een technische ingreep. De oude slug stuurt al met een 308 door, dus inkorten is veilig.

## Laag (backlog)

**5. `http://www.wonzo.nl/` neemt 2 stappen:** eerst 301 naar `https://www`, dan 308 naar `https://wonzo.nl/`. Dat is onschadelijk; met één regel bij Hostinger wordt het één stap.

**6. IndexNow ontbreekt.** Dat helpt alleen Bing, Yandex en Naver, niet Google. Het vraagt een sleutelbestand en een melding na elke catalogusronde.

**7. De titel van de startpagina is kort** ("WonZo — Slim spul voor thuis", 28 tekens). Er is ruimte voor wat de winkel verkoopt, bijvoorbeeld wonen, tuin en dieren.

## In orde (gemeten)

- **Doorverwijzingen:** `http` → `https` (301), `www` → het hoofddomein (308, nieuw sinds 27-11), een slash aan het eind en `/nl/…` → 308, `/en/winkelwagen` → `/en/cart`, de verplaatste categorie `/buitenleven/thuis-sporten` → `/sport/thuis-sporten`, een oude productslug → de huidige.
- **`noindex` en 404:** zoeken en winkelwagen hebben `noindex`. Een onbekend adres en een onbekend product geven een echte 404 met `noindex`. `/beheer` → 307 naar het inlogscherm, `/api/` staat uit in robots.
- **Snelheid van de server:** 0,10 s tot de eerste byte. De HTML is gecomprimeerd met gzip (startpagina 16 kB over de lijn) en blijft ruim onder de grens van 2 MB.
- **Afbeeldingen:** `next/image` met `fill` in een container met vaste maat (dus geen verspringing). De hoofdfoto laadt met `fetchPriority="high"`, de rest lazy. Een `og:image` per product (opgelost sinds 27-11).

## Ruwe meting

Opgeslagen buiten de repo, in de tijdelijke map van de sessie (`wz-tech`). Opnieuw meten: de curl-opdrachten in deze sessie, 1 per seconde.

## Uitgevoerd (2026-12-08, branch `feature/koopgids-opbergen`, nog niet live)

| # | Punt | Stand |
|---|---|---|
| 1 | Bots 403 | **Eigenaar:** Search Console en Bing Webmaster Tools; zo nodig de botbescherming in hPanel |
| 2 | CSP | Gebouwd als `Report-Only` met een nonce per verzoek; lokaal geen enkele melding. Afdwingen na een periode live (D-39) |
| 3 | `lastmod` | Gebouwd: per product de laatste zichtbare wijziging; lokaal bij 684 van 728 adressen |
| 4 | Lange URL's | Gebouwd: de woorden tot 60 tekens; oude adressen 308. Lokaal is het langste adres 101 tekens met `localhost:3000`, op wonzo.nl dus 96 |
| 5 | `http://www` 2 stappen | **Eigenaar/CDN:** de eerste stap zet Hostinger, vóór de applicatie |
| 6 | IndexNow | Gebouwd: uit tot `INDEXNOW_KEY` op de live site staat |
| 7 | Titel startpagina | Gebouwd: "WonZo — Slim spul voor thuis, tuin, sport en dieren" |
