# Actieplan SEO wonzo.nl (2026-12-08)

Volgt op `ACTION-PLAN.md` (27-11). Rapport: `FULL-AUDIT-REPORT-2026-12-08.md`.

Per punt staat erbij:
- **waarom:** de waarneming waar het op rust;
- **hangt af van:** welk punt eerst moet;
- **mislukt als:** waaraan je ziet dat het niet werkte;
- **meten:** wat je kunt volgen zonder de audit opnieuw te draaien.

## Kritiek: deze week

1. **Googlebot-toegang bevestigen** (eigenaar). In Search Console "Live URL testen" op `/`, `/wonen` en een productpagina, en de sitemap indienen. Daarna hetzelfde in Bing Webmaster Tools.
   - Waarom: de CDN geeft een nagemaakte Googlebot een 403. Of de echte ook geweigerd wordt, is niet bekend.
   - Hangt af van: niets. Alles hieronder heeft pas zin als dit in orde is.
   - Mislukt als: "Live URL testen" een 403 laat zien. Pas dan de botbescherming in hPanel aan.
   - Meten: Search Console › Pagina's, het aantal geïndexeerde adressen. Er zijn er 592 in de sitemap.

## Hoog: binnen 1 à 2 weken

2. **Eigen namen invoeren** (eigenaar, in `/beheer/productteksten`). Begin met de drie "Koffer"-artikelen en de namen met Zweedse woorden of dubbele aantallen. De voorstellen staan in `PRODUCTINLEIDINGEN-concept.md`.
   - Waarom: 11 van de 56 namen in de steekproef zijn rommelig, en 33 titels zijn langer dan 60 tekens.
   - Mislukt als: het oude adres niet met een 308 doorstuurt (controleer met `curl -I`).
   - Meten: in Search Console de CTR van die productpagina's.
3. **De 18 conceptinleidingen nalezen en invoeren** (eigenaar).
   - Waarom: elke productpagina heeft alleen de tekst van BigBuy, die overal hetzelfde is.
   - Mislukt als: de inleiding niet in de meta description staat (bekijk de bron van de pagina).
   - Meten: "Gecrawld, niet geïndexeerd" in Search Console moet voor deze adressen dalen.
4. **`INDEXNOW_KEY` instellen** (eigenaar, bij Hostinger).
   - Mislukt als: `https://wonzo.nl/indexnow.txt` nog 404 geeft.
   - Meten: Bing Webmaster Tools › IndexNow.

## Middel: binnen een maand

5. **Uitverkocht: 404 of een pagina laten staan?** (keuze van de eigenaar, raakt D-02 regel 5).
   - Waarom: vijf producten uit de steekproef van 27-11 geven nu 404. Komt de voorraad terug, dan begint zo'n pagina bij nul.
   - Mogelijkheid: de pagina laten staan met "tijdelijk uitverkocht", zonder knop, met `OutOfStock` in de markering, en pas na bijvoorbeeld 30 dagen een 404 of 410.
   - Dat is een nieuwe keuze, niet gebouwd.
6. **Categorieën pagineren of inkorten** (keuze van de eigenaar, open sinds 27-11).
   - Waarom: `/wonen` is 1,3 MB HTML met 226 producten.
   - Hangt af van: `docs/SCHERMEN.md` zegt er niets over.
   - Mislukt als: de pagina's 2 en verder geen crawlbare `<a href>` hebben, of geen eigen canonical.
7. **Langere meta descriptions voor de hoofdcategorieën** (Claude, in `messages/`). Doel: 120–155 tekens, nu 44–65.
8. **De 404-pagina een eigen titel en `lang` geven** (Claude, onderzoek). Nu staat er de titel van de startpagina en `<html id="__next_error__">`.

## Laag: backlog

9. Een antwoordtijd op de contactpagina, zodra de eigenaar er een opgeeft.
10. `handlingTime` in de verzendmarkering (datacontract `types.ts`).
11. Slugs die midden in een maat eindigen (`…-40-x-245517`): lost zich per product op met een eigen naam.

## Doorlopend

- **`lastmod` over een week nakijken.** Nu hebben alle 540 producten 2026-12-07. Het moet gaan verschillen per product.
- Core Web Vitals meten: PageSpeed met een eigen API-sleutel, of het rapport in Search Console zodra er verkeer is.
- CSP afdwingen (D-39) na een periode live zonder meldingen.
- Deze audit herhalen met dezelfde steekproef (`raw/crawl.txt`), nadat namen en inleidingen zijn ingevoerd.
