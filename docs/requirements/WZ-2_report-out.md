# WZ-2 — Report-out: SEO, AEO en GEO van de winkel

- **Branch:** `feature/wz-2-seo-aeo-geo`, basis `d42b5cb` (WZ-1)
- **Datum:** 2026-12-12
- **Status:** gereed voor commit. Niet gecommit. GATE 3 (commit en push) en GATE 4 (uitrol) zijn nog open.
- **Bronnen:** `WZ-2_seo-aeo-geo.md` (plan, met antwoorden van de gebruiker), `WZ-2_seo-spec.md`, `WZ-2_testrapport.md` (baseline en na-meting), D-40 in `docs/DECISIONS.md`.

Claimlabels: `GEMETEN 2026-12-12` bij een meting. Metingen zijn lokaal, op de mock-catalogus, tenzij anders vermeld. Wat niet gemeten is, staat als restpunt.

---

## 1. Samenvatting

- Categorie- en zoekpagina's: de productkaarten zijn h3 onder een zichtbare h2 ("Alle producten in …" of "Zoekresultaten"). Het aantal h2 daalde, maar het criterium van maximaal 4 is niet gehaald (§ 5).
- De 404-pagina heeft een eigen titel en omschrijving in NL en EN, met status 404 en `noindex`.
- Elke categorie- en subcategoriepagina heeft een eigen omschrijving van 125 tot 149 tekens, zonder "gratis".
- Organization-markup heeft `hasMerchantReturnPolicy` en `contactPoint`. Er staan geen `sameAs` en geen telefoonnummer in (de gebruiker koos dat).
- Bedrijfsfeiten staan in één module, `src/lib/company-facts.ts`.
- `llms.txt` noemt 24 subcategorie-adressen (12 NL, 12 EN). Het waren er 0.
- Categoriepagina's zijn gepagineerd per 48 (D-40, keuze van de gebruiker).
- Zoeken, winkelwagen en afrekenen zijn `noindex` zonder canonical en hreflang.
- Geen `FAQPage`-markup en geen `WebSite`/`SearchAction`.

Alle checks groen, behalve de punten die niet gemeten zijn (§ 3 en § 5).

---

## 2. Wat er veranderd is

### Per S-item uit de spec

| Item | Wat | Status |
|---|---|---|
| S-01 | 404: eigen titel en omschrijving, NL en EN; status 404; `noindex` | Gedaan. Restpunt bij de omschrijving: § 5 |
| S-02 | Kaarten h3 onder een zichtbare h2 | Gedaan. Criterium "≤ 4 h2" niet gehaald: § 5 |
| S-03 | Omschrijvingen van categorieën en subcategorieën: 120–155 tekens, uniek, bedragen uit de bron | Gedaan. 125–149 tekens |
| S-04 | Paginering per 48, `?pagina=N` (D-40, keuze A) | Gedaan. Niet op de echte catalogus gemeten |
| S-05 | Organization: `hasMerchantReturnPolicy`, `contactPoint`; geen `sameAs`, geen telefoon | Gedaan. Rich Results Test niet uitgevoerd |
| S-06 | Bedrijfsfeiten in `src/lib/company-facts.ts` | Gedaan. Test: markup, `llms.txt` en pagina noemen dezelfde bedragen (`geo.test.ts`) |
| S-07 | `llms.txt` met subcategorieën | Gedaan (24 adressen). Het blok "Veelgestelde vragen" staat erin, in NL en EN (lead, `GEMETEN 2026-12-12`, curl op de lokale dev-server). |
| S-08 | Definitie "Wat is WonZo?" op `/zo-werkt-wonzo` | Tekst akkoord (gebruiker, 2026-12-12). `Organization.description` is gelijk aan de zichtbare tekst (test). De definitie staat in de eerste HTML, onder de h2 "Wat is WonZo?", met "eenmanszaak in Arnhem (KvK 42126738)" (lead, `GEMETEN 2026-12-12`, curl op de lokale dev-server). |
| S-09 | Vraagkoppen op `/zo-werkt-wonzo` en `/retour` | Gebouwd. `/zo-werkt-wonzo`: "Wat is WonZo?", "Waar komen de spullen vandaan?", "Hoe lang duurt bezorging?", "Wat kost verzending?", "Wat als iets niet meer op voorraad is?", "Kan ik retourneren?". `/retour`: "Hoe werkt retourneren?" en "Naar welk adres stuur je een retour?"; de koppen van het formulier zelf ("Je bestelling opzoeken") zijn bewust geen vraag (lead, `GEMETEN 2026-12-12`, curl op de lokale dev-server). |
| S-10 | `FAQPage` | Niet gebouwd (gebruiker, 2026-12-12) |
| S-11 | `noindex` zonder canonical en hreflang op zoeken, winkelwagen, afrekenen | Gedaan. `GEMETEN 2026-12-12` |
| S-12 | Sitemaptest | Gedaan. 92 `<loc>`, geen `pagina=`-adres. Het testrapport noemt de overige controles niet apart |
| S-13 | AI-crawlers | Ongewijzigd: alles toegestaan (gebruiker, 2026-12-12) |
| S-14 | `WebSite`/`SearchAction` | Niet gebouwd (plan) |

`hasShippingService` is niet gebouwd: de spec liet het weg als de regel "grote artikelen per stuk" niet goed te beschrijven is, en elk product draagt de echte verzendkosten al in zijn eigen markup (lead, nagekeken in `src/lib/structured-data.ts`).

### Nieuwe of gewijzigde onderdelen

- `src/lib/company-facts.ts` (nieuw): bedrijfsfeiten uit één plek.
- `src/components/catalog/Pagination.tsx` (nieuw): paginering met `<nav aria-label>`.
- `src/lib/catalog/category-meta.ts` (nieuw): omschrijvingen per categorie.
- `src/lib/catalog/query.ts`: paginering (`PAGE_SIZE` 48, `pagina`).
- `src/lib/seo.ts`: `noindex`-optie; canonical en `noindex,follow` bij paginering.
- `scripts/e2e-servers.mjs` (nieuw): testservers op 3100 en 3101.
- Mock-scenario `CATALOG_MOCK_SCENARIO=many`: alleen voor de mock, en alleen met die variabele. Bedoeld om paginering te testen.
- Teksten in `messages/nl.json` en `messages/en.json`: 630 sleutels per taal.
- Tests: `tests/unit/wz2-seo.test.ts` (nieuw), `tests/unit/geo.test.ts`, `tests/e2e/pagination.spec.ts` (nieuw), `tests/e2e/shop.spec.ts`.
- Documenten: D-40 in `docs/DECISIONS.md`, `docs/SCHERMEN.md`.

Geen wijziging aan geld, bestellingen, betalingen of de database. Geen nieuwe dependency.

---

## 3. Baseline en na-meting

### Checks (`GEMETEN 2026-12-12`)

| Commando | Baseline (d42b5cb) | Na |
|---|---|---|
| `pnpm lint` | geslaagd | geslaagd |
| `pnpm typecheck` | geslaagd | geslaagd |
| `pnpm test` | 392 tests, 32 bestanden | 426 tests, 33 bestanden, alle geslaagd |
| check-messages | 598 sleutels per taal | PASS, 630 sleutels per taal |
| `pnpm test:e2e` | 33 geslaagd, 1 overgeslagen | 55 geslaagd, 1 overgeslagen |
| axe | — | 0 overtredingen |
| `pnpm audit` | schoon | schoon |
| validate-template | PASS | PASS |

Mutatiecheck: een categorieomschrijving van 243 tekens liet `pnpm test` falen (1 test). Daarna is het bestand teruggezet.

### Zoekmachine-gerichte metingen

| Meting | Baseline | Na |
|---|---|---|
| Titel 404 | titel van de startpagina | "Pagina niet gevonden" (NL), eigen titel in EN |
| Koppen `/wonen` (h1 / h2 / h3) | 1 / 13 / 0 | 1 / 5 / 9 |
| Koppen subcategorie `opslag-en-organisatie` | 1 / 7 / 0 | 1 / 5 / 3 |
| Koppen `/zoeken?q=a` | 1 / 21 / 0 | 1 / 3 / 19 |
| Omschrijving categorieën (tekens) | 44–90 | 125–149 |
| Canonical en hreflang op zoeken, winkelwagen, afrekenen | aanwezig | weg (`noindex`) |
| `llms.txt`, subcategorie-adressen | 0 | 24 |
| Sitemap, `<loc>` | 92 | 92; geen `pagina=`-adres |
| Organization-markup | geen `contactPoint`, geen retourbeleid | `contactPoint` en `hasMerchantReturnPolicy` (NL, 14 dagen, ReturnByMail) |
| `/wonen`, aantal kaarten en HTML-grootte | 285 kaarten, 1.968.608 bytes (lokaal, spec) | 48 kaarten, 280.307 bytes (mock `many`) |

De omvang van `/wonen` na de wijziging is gemeten met de mock-variant met veel artikelen, niet met de echte catalogus (meer dan 90 producten niet getest).

---

## 4. Keuzes van de gebruiker (2026-12-12)

| Vraag | Keuze |
|---|---|
| Paginering (D-40) | Pagina's van 48, `?pagina=N` (optie A) |
| FAQPage-markup (S-10) | Niet bouwen. Google toont geen FAQ-resultaten meer (GEDOCUMENTEERD 2026-12-12) |
| Bedrijfsgegevens | Rechtsvorm "eenmanszaak" erbij. Geen telefoon, geen `sameAs` |
| AI-crawlers (S-13) | Alles blijven toestaan. `robots.ts` ongewijzigd |
| Teksten (omschrijvingen en definitie) | Akkoord |
| GATE 1 en GATE 2 | GO |

---

## 5. Afwijkingen en restpunten

- **S-02, aantal h2.** De Tester telde 5 h2 op `/wonen` en de subcategorie, maar twee daarvan zijn de vaste koppen in de voettekst ("Klantenservice", "Bedrijfsgegevens"). In `main` staan er 3: "Alle producten in Wonen", "Waar let je op …" en "Zo koop je bij WonZo" (lead, `GEMETEN 2026-12-12`, curl op de lokale dev-server). Het criterium (≤ 4) gaat over de inhoud; de e2e-test telt `main h2` en slaagt. Gehaald.
- **404, omschrijving.** In de HTML van de server staan de eigen titel en de eigen omschrijving (curl op de lokale dev-server, `GEMETEN 2026-12-12`). Na hydratatie in de browser staan er twee `<title>` en twee `<meta name="description">` in de head. De eerste is de 404-tekst, de tweede de omschrijving van de startpagina. Oorzaak: de 404 heeft zowel `generateMetadata` als `<title>`/`<meta>` in het component. Zoekmachines lezen de server-HTML; de dubbele tags zijn een restpunt.
- **404 en de description in de Playwright-meting.** Het testrapport meet de omschrijving na hydratatie en vindt de omschrijving van de startpagina. Dat is hetzelfde restpunt.
- **Paginering buiten bereik.** `?pagina=3` op een pagina met 2 pagina's geeft status 200, een lege staat met link terug, en `noindex,follow`. Geen 404. Het plan stond acceptatie toe. D-40 noemt dit `AANNAME`: `generateMetadata` leest de catalogus niet. Op de echte catalogus nog niet gemeten (na livegang)..
- **Paginering op de echte catalogus.** Niet gemeten. De 280 KB geldt voor 48 kaarten in de mock.
- **Canonical op poort 3101 wijst naar localhost:3100.** Testartefact: `NEXT_PUBLIC_SITE_URL` wordt bij de bouw vastgelegd. Geen bug in de winkel.
- **Datum "Bijgewerkt op" op `/zo-werkt-wonzo`.** Komt uit één constante (`FACTS_UPDATED`, 2026-12-12). Wie die datum bijhoudt, is nog niet gekozen: een vraag voor de eigenaar. Bij een wijziging van een bedrijfsfeit hoort hij mee te veranderen..
- **Status D-40 in `docs/DECISIONS.md`.** De sectie staat nog op `OPEN`. Het besluit staat in de tekst en in het beslislog (2026-12-12). Claude zet de status niet op `DECIDED`. Dat doet de lead of de gebruiker.
- **Niet uitgevoerd:** Rich Results Test, Search Console, Bing Webmaster Tools, de echte catalogus met meer dan 90 producten, het live CDN (botgedrag, 403), `pnpm build` (migreert de database), `pnpm test:db`.
- **Nulmetingen ontbreken.** Core Web Vitals, geïndexeerde pagina's, en de vaste lijst van 10 AI-vragen uit het meetplan zijn niet gemeten. De bron geeft geen nulmeting voor AI-vermeldingen.
- **Eén e2e-test overgeslagen.** Dat was zo in de baseline ook.

---

## 6. Eigenaarsacties (buiten de code, belangrijkste eerst)

1. **Search Console en Bing Webmaster Tools.** "Live URL testen" op `/`, `/wonen` en een product. De CDN gaf Googlebot en bingbot 403 (audit 2026-12-08). Pas zo nodig de botbescherming in hPanel aan (D-39). Dit gaat voor alles.
2. **`INDEXNOW_KEY` instellen** op de live site (D-39).
3. **CSP afdwingen** na een periode zonder meldingen, en akkoord geven op de kortere productadressen (D-39).
4. **Productnamen en -inleidingen invullen** in `/beheer/productteksten` (D-07). Bij de audit van 2026-12-08 had 91 % van de productpagina's geen eigen inleiding.
5. **Na livegang:** Rich Results Test op de startpagina en een productpagina. Sitemap indienen in Search Console en Bing Webmaster Tools.
6. **Bijhouder van "Bijgewerkt op"** op `/zo-werkt-wonzo` kiezen (O-8).
7. **Optioneel:** echte profielen buiten de site (bijvoorbeeld een Google Bedrijfsprofiel of een KvK-profiel). Alleen bestaande profielen. Dan pas `sameAs` overwegen.

---

## 7. Controle na de uitrol (door de gebruiker)

Claude heeft geen verzoeken naar wonzo.nl gedaan. Deze controles zijn voor na GATE 4.

1. `https://wonzo.nl/bestaat-niet` (en `/en/…`): status 404, titel "Pagina niet gevonden | WonZo" of de Engelse variant.
2. `https://wonzo.nl/wonen`: één h1; een zichtbare kop "Alle producten in Wonen"; hoogstens 48 productkaarten; de paginering onderaan werkt.
3. `https://wonzo.nl/wonen?pagina=2`: titel bevat "— pagina 2".
4. `https://wonzo.nl/zoeken?q=test`: `noindex` in de HTML.
5. `https://wonzo.nl/llms.txt`: bevat subcategorie-adressen.
6. `https://wonzo.nl/sitemap.xml`: geen `?pagina=`-adressen.
7. `https://wonzo.nl/zo-werkt-wonzo`: definitie "Wat is WonZo?" staat bovenaan, en het bijgewerkt-datum klopt.
8. Rich Results Test (zie § 6, punt 5).

---

## 8. Vervolgstappen

1. **Lead:** beslissen over het criterium "≤ 4 h2" (§ 5).
2. **Lead of gebruiker:** status D-40 in `docs/DECISIONS.md` zetten. Claude doet dat niet.
3. **Lead:** besluiten over de dubbele `<title>` en `<meta>` op de 404 (opruimen of accepteren).
4. **Eigenaar:** kiezen wie de datum "Bijgewerkt op" bijhoudt.
5. **GATE 3:** commit en push pas na GO van de gebruiker.
6. **GATE 4:** uitrol door de gebruiker, daarna de controle uit § 7 en de eigenaarsacties uit § 6.
