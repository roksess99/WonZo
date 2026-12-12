# WZ-2 testrapport

## Baseline (GEMETEN 2026-12-12)

Commit d42b5cb (feature/wz-2-seo-aeo-geo, WZ-1). Vers gebouwde `.next-e2e`, mock-catalogus, productieserver op :3100 (zelfde env als playwright.config.ts). Geen requests naar wonzo.nl.

| Commando | Resultaat |
|---|---|
| pnpm lint | geslaagd |
| pnpm typecheck | geslaagd |
| pnpm test | 32 bestanden, 392 tests geslaagd |
| check-messages | PASS, 598 sleutels per taal |
| pnpm test:e2e | 33 geslaagd, 1 overgeslagen |
| pnpm audit | geen bekende kwetsbaarheden |
| validate-template | PASS |
| git status na e2e | tsconfig.json ongewijzigd |

### Huidige toestand per S-item

- S-01: `/bestaat-niet` (404) en `/en/does-not-exist` krijgen de titel van de home in de eigen taal ("WonZo — Slim spul voor thuis", "WonZo — Clever things for home") en dezelfde description als de home. Home-titel: "WonZo — Slim spul voor thuis, tuin, sport en dieren".
- S-02 (DOM na streaming, Playwright): `/wonen` h1=1 h2=13 h3=0 (9 kaart-h2); `/wonen/opslag-en-organisatie` h1=1 h2=7 h3=0; `/zoeken?q=a` h1=1 h2=21 h3=0. Kaartkoppen zijn dus h2, geen h3.
- S-03: description-lengte hoofdcategorieën: wonen 65, tuin 49, buitenleven 54, sport 44, dieren 54; subcategorieën: decoratie 90, meubels 48, opslag-en-organisatie 77.
- S-04: `/wonen` HTML 103.905 bytes; 9 productkaarten.
- S-05: OnlineStore-JSON-LD heeft: @context, @type, @id, name, legalName, url, logo, email, vatID, identifier (KvK), address (PostalAddress), areaServed. Geen sameAs, contactPoint, telephone, openingsuren, retourbeleid.
- S-07: `/llms.txt` bevat 0 subcategorie-URL's (27 regels met http: pagina's, 1 gids, hoofdcategorieën).
- S-11: `/zoeken?q=a`, `/winkelwagen`, `/afrekenen` hebben allemaal robots noindex, een canonical zonder query, en hreflang nl, en, x-default.
- S-12: `/sitemap.xml` bevat 92 `<loc>`.

## Omgeving en voorbehouden
Mock-catalogus (9 producten in wonen), dus aantallen producten en sitemap wijken af van live. Probe-script stond in de scratchmap, niet in de repo.

## Na-meting (GEMETEN 2026-12-12)

Branch feature/wz-2-seo-aeo-geo, werkboom met de WZ-2-wijzigingen (niet gecommit). Vers gebouwde `.next-e2e`, mock-catalogus, servers 3100 en 3101 (many) met dezelfde lege env als playwright.config.ts. Geen requests naar wonzo.nl.

| Commando | Baseline | Na |
|---|---|---|
| pnpm lint | geslaagd | geslaagd |
| pnpm typecheck | geslaagd | geslaagd |
| pnpm test | 392 (32 bestanden) | 426 (33 bestanden), alle geslaagd |
| check-messages | 598 sleutels | PASS, 630 sleutels per taal |
| pnpm test:e2e | 33 geslaagd, 1 overgeslagen | 55 geslaagd, 1 overgeslagen |
| pnpm audit | schoon | schoon |
| validate-template | PASS | PASS |
| git status na e2e | tsconfig ongewijzigd | tsconfig ongewijzigd; geen luisterende processen op 3100/3101 |

### Per S-item (DOM na streaming, Playwright, tenzij anders vermeld)

| Item | Baseline | Na | Oordeel |
|---|---|---|---|
| S-01 404 | titel van de home, description van de home | status 404, robots noindex; titel "Pagina niet gevonden" / "Page not found"; description blijft die van de home (alleen de titel is gewijzigd). Na hydratatie 2 `<title>` (zo besloten) | geslaagd voor titel; description onveranderd |
| S-02 koppen | /wonen h1=1 h2=13 h3=0; opslag h2=7 h3=0; /zoeken h2=21 h3=0 | /wonen 1/5/9; opslag 1/5/3; /zoeken?q=a 1/3/19 (kaarten nu h3) | geslaagd |
| S-03 description | wonen 65, tuin 49, buitenleven 54, sport 44, dieren 54; decoratie 90, meubels 48, opslag 77 | 144, 137, 131, 149, 131; 141, 125, 142; EN living 135, garden 145. Geen "gratis"/"free" | geslaagd (120-155) |
| S-04 /wonen (3100) | 103.905 bytes, 9 kaarten | 106.204 bytes, 9 kaarten, canonical zonder parameter | geslaagd |
| S-04 paginering (3101) | niet bestaand | /wonen 48 kaarten, 280.307 bytes; ?pagina=2 42 kaarten, canonical met ?pagina=2, title "Wonen — pagina 2"; ?pagina=3 en =99: 0 kaarten, robots "noindex, follow", canonical naar /wonen | geslaagd |
| S-05 OnlineStore | geen contactPoint, retourbeleid, description | contactPoint (customer service, e-mail, url, nl/en), hasMerchantReturnPolicy (NL, 14 dagen, ReturnByMail), description gelijk aan de zichtbare tekst onder "Wat is WonZo?" op /zo-werkt-wonzo (1 treffer); geen sameAs, geen telephone | geslaagd |
| S-07 llms.txt | 0 subcategorie-URL's | 24 (12 NL, 12 EN) | geslaagd |
| S-11 noindex | noindex, canonical en 3 hreflang | /zoeken?q=a, /winkelwagen, /afrekenen: noindex, geen canonical, geen alternate (ook in ruwe HTML) | geslaagd |
| S-12 sitemap | 92 `<loc>` | 92 `<loc>`, 0 keer `pagina=` | geslaagd |

Mutatiecheck: categorie-omschrijving "wonen" (nl.json regel 40) verlengd tot 243 tekens: `pnpm test` faalde (1 mislukt, 425 geslaagd; wz2-seo.test.ts "every page has 120-155 characters"). Daarna teruggezet: `git diff messages/nl.json` identiek aan die van vóór de check.

## Voorbehouden na-meting
- Op 3101 wijst de canonical naar localhost:3100: NEXT_PUBLIC_SITE_URL is bij de bouw vastgelegd; testartefact, geen bug.
- 404-description is nog die van de home (niet in S-01 benoemd als wijziging; niet beoordeeld).
- NIET UITGEVOERD: Rich Results Test, Search Console, echte catalogus met meer dan 90 producten, live CDN/botgedrag op wonzo.nl, `pnpm build` (migreert de database), `pnpm test:db`.
- Mock-catalogus: aantallen in sitemap en llms.txt wijken af van live.

**Toelichting lead bij S-01 (`GEMETEN` 2026-12-12, curl op de lokale dev-server
`localhost:3000/bestaat-niet-xyz`, huidige werkmap):** de HTML van de server heeft
status 404, `noindex`, `<title>Pagina niet gevonden | WonZo</title>` en de eigen
omschrijving. Dat is wat een crawler leest. De omschrijving van de startpagina die
de Tester zag, staat er pas na hydratatie bij (tweede `<meta>` in de head, zie de
afwijking in het implementatierapport). Voor zoekmachines is S-01 dus vervuld; in de
browser blijven er twee titels en twee omschrijvingen in de head.
