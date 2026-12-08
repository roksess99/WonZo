# Actieplan SEO wonzo.nl (2026-11-27)

Volgorde: eerst wat indexeren kan blokkeren, dan wat elke pagina raakt, dan inhoud. Wat een keuze van de eigenaar vraagt, staat erbij.

## Kritiek / eerst bevestigen (deze week)

1. **Toegang van Googlebot bevestigen** in Search Console: URL-inspectie › "Live URL testen" op `/`, `/wonen` en een productpagina. Een 403 daar betekent dat de botbescherming van Hostinger Google tegenhoudt. Daarna Bing Webmaster Tools. *Door de eigenaar (inloggen).* Sitemap daar ook indienen.

## Hoog (binnen 1 week)

2. **`www.wonzo.nl` → 301 naar `https://wonzo.nl`.** Hostinger-instelling, of een regel in de proxy op de host. Klein.
3. **Opgeschoonde productnaam** voor titel, H1 en alt: "(n pcs)" en afmetingen eruit, een maximale lengte, en een lijst van namen die niet Nederlands zijn voor de eigenaar. Werk in `src/lib/catalog/` (adapter). Middel.
4. **Meta description per product** beginnen met prijs en levertijd, afkappen op ongeveer 155 tekens. Klein.
5. **Batterij-artikelen (buiten SEO):** conflict D-02/D-36 voorleggen aan de eigenaar, zie het rapport. *Keuze van de eigenaar.*

## Middel (binnen 1 maand)

6. `og:image` voor de site en per product, `twitter:card` `summary_large_image`. Klein.
7. `BreadcrumbList` en `WebSite` in de markering. Klein.
8. Eigen meta description en 60 tot 120 woorden tekst per (sub)categorie, in `messages/` (NL en EN). Middel.
9. Categoriepagina's pagineren (`/wonen`: 1,36 MB, 239 foto's), met crawlbare pagina-links. Middel. *Keuze van de eigenaar: pagineren of de hoofdcategorie een selectie laten tonen.*
10. Eigen inleiding bij de best verkopende producten. Vraagt een tekstveld per artikel in database en beheer. Groot. *Keuze van de eigenaar.*

## Laag (backlog)

11. `<lastmod>` in de sitemap.
12. 404-pagina: eigen titel en `lang`.
13. Lege `<h2>` op de productpagina weghalen.
14. `fetchpriority="high"` op de eerste productfoto van een categorie.
15. `handlingTime` in de verzendmarkering. `returnFees` pas na het antwoord op D-09 / vraag 24.

## Doorlopend

- Core Web Vitals meten (PageSpeed met eigen sleutel, of Search Console zodra er verkeer is).
- Elke maand in Search Console kijken naar indexering, "Gecrawld, niet geïndexeerd" (een teken van dubbele inhoud) en zoekopdrachten.
- Na fase 3 met echte catalogus: deze audit herhalen met dezelfde steekproef (`raw/crawl.txt`).

---

## Stand van zaken (2026-11-27, branch `feature/seo-audit-fixes`, nog niet live)

| # | Punt | Stand |
|---|---|---|
| 2 | `www` → hoofddomein | **Gedaan** in `src/proxy.ts` (308, pad en query blijven). Werkt alleen als de CDN van Hostinger de host doorgeeft. Na de uitrol nagaan met `curl -I https://www.wonzo.nl/` |
| 3 | Productnamen | **Niet gedaan**, op verzoek van de gebruiker |
| 4 | Meta description per product | **Gedaan**: prijs en levertijd eerst, maximaal 155 tekens |
| 5 | Batterij-artikelen (D-02/D-36) | **Open**: keuze voor de eigenaar |
| 6 | `og:image` | **Gedaan**: het vierkante merkteken voor de site (`summary`), de eerste productfoto via het eigen domein (`summary_large_image`) |
| 7 | `BreadcrumbList`, `WebSite` | **Gedaan** (product, categorie, subcategorie; startpagina NL en EN) |
| 8 | Teksten per (sub)categorie | **Gedaan**: een eigen inleiding en description per subcategorie, en uitleg onderaan elke categoriepagina met bedragen uit de code. Door Claude geschreven: de eigenaar leest ze na |
| 9 | Pagineren | **Open**: keuze voor de eigenaar (pagineren, of een selectie op de hoofdcategorie); `docs/SCHERMEN.md` zegt er niets over |
| 10 | Eigen productinleiding | **Gedaan**: `/beheer/productteksten`, tabel `product_texts` (migratie 0014). De teksten zelf schrijft de eigenaar |
| 11 | `lastmod` | **Niet gedaan**: de catalogus kent geen betrouwbare wijzigingsdatum (alleen `addedAt`). Een verkeerde `lastmod` leert Google het veld te negeren |
| 12 | 404-pagina | **Bijgesteld**: de status 404 en `noindex` kloppen. Next.js zet de 404-inhoud alleen in de RSC-payload; de HTML is een lege foutpagina (`<html id="__next_error__">`), ook bij een minimale pagina met alleen `notFound()`. Zonder JavaScript zie je dus niets. Voor zoekmachines maakt het niets uit. Oorzaak niet gevonden, apart uit te zoeken |
| 13 | Lege `<h2>` | **Vervalt**: een meetfout. Die kop begint met een icoon (`<svg>`) en heeft wel tekst |
| 14 | `fetchpriority` | **Gedaan**: eerste rij en hoofdfoto `loading="eager"` plus `fetchPriority="high"` (`priority` is verouderd in Next.js 16) |
| 15 | `handlingTime` | **Niet gedaan**: `Delivery` kent alleen het totaal; splitsen is een wijziging van het datacontract (`types.ts`) |
