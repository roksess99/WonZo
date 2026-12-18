# WZ-2 — SEO, AEO en GEO van de winkel

Plan volgens `docs/WERKWIJZE.md`. Spec: `WZ-2_seo-spec.md` (zelfde map); de
item-id's (S-01 …) verwijzen daarnaar. Branch `feature/wz-2-seo-aeo-geo`, bovenop
WZ-1 (`d42b5cb`).

## Doel

Zoekmachines en AI-assistenten vinden, begrijpen en citeren WonZo correct: elke
pagina heeft een eigen, kloppende titel en omschrijving, een bruikbare
koppenstructuur, en bedrijfsfeiten die op één plek staan en overal hetzelfde zeggen.

## Acceptatiecriteria

- [ ] S-01: de 404 heeft een eigen titel en omschrijving (NL en EN), status 404, `noindex`.
- [ ] S-02: categorie, subcategorie en zoeken: één h1, ≤ 4 h2, kaarten h3 onder een
      zichtbare h2 "Alle producten in …"/"Zoekresultaten"; WZ-1-e2e (geen kopsprong) groen.
- [ ] S-03: elke categorie en subcategorie heeft een omschrijving van 120–155 tekens,
      uniek, met bedragen uit de bron (test).
- [ ] S-05: Organization met `hasMerchantReturnPolicy` en `contactPoint` (alleen
      bevestigde velden); geen `sameAs` of telefoon zonder waarde van de eigenaar (test).
- [ ] S-06: bedrijfsfeiten uit één module `src/lib/company-facts.ts`, gebruikt door
      markup, `llms.txt` en `/zo-werkt-wonzo` (test: dezelfde bedragen).
- [ ] S-07: `llms.txt` noemt elke subcategorie en de vraag-antwoordonderwerpen (test).
- [ ] S-08/S-09: "Wat is WonZo?" als zelfstandige definitie; vraagkoppen met direct
      antwoord op `/zo-werkt-wonzo` en `/retour`.
- [ ] S-11: zoeken, winkelwagen en afrekenen: `noindex` zonder canonical en hreflang.
- [ ] S-12: sitemaptest (geen `noindex`-URL, geen uitverkocht product, wederzijdse hreflang).
- [ ] S-04 (paginering) alleen volgens het besluit in D-40.
- [ ] `pnpm lint`, `typecheck`, `test`, `test:e2e`, `audit`, validator groen;
      nieuwe teksten in `messages/nl.json` én `en.json`.

## Analyse (samenvatting)

Analyst (2026-12-12, lokaal) en audit 2026-12-08: de technische basis is gebouwd
(metadata op alle routes, Product/Offer/Breadcrumb/ItemList, sitemap met
`lastmod`, IndexNow-code, `llms.txt`, uitverkocht-pagina's, CSP Report-Only). Open:
404-metadata, te korte categorie-omschrijvingen, Organization-markup, feiten
verspreid, `llms.txt` zonder subcategorieën, geen paginering (`/wonen` 1,97 MB), en
een gevolg van WZ-1: 285 h2-koppen op `/wonen`. Het grootste SEO-gat ligt buiten de
code: 403 voor Googlebot/bingbot van de CDN, en 91 % van de productpagina's zonder
eigen naam of inleiding.

## Raakt (invarianten en regels)

- `.claude/rules/frontend.md` § SEO: markup = paginainhoud, geen sterren zonder
  echte beoordelingen; § Componenten: statische inhoud in de eerste HTML.
- D-02, D-07, D-12, D-13 (bedragen uit `shippingPolicy`), D-35 (geen superlatieven
  of nep-urgentie), D-38, D-39, D-40 (nieuw, paginering).
- Geen geld-, order- of databasewijziging. Paginering leest de bestaande catalogus.

## Besluit en afgewezen opties

- **S-02 optie (b):** h2-sectiekop vóór het raster en kaarten h3. Afgewezen: kaarten
  h2 laten (kopoverzicht onbruikbaar) en kaarttitels zonder kop.
- **Geen `WebSite`/`SearchAction` (S-14):** `/zoeken` is `noindex`; levert niets op.
- **AI-crawlers:** de bestaande regel (alles toestaan, GEO-analyse 2026-11-21) blijft,
  tenzij de eigenaar anders kiest.
- **Geen nieuwe dependency.**

## Open vragen voor de gebruiker of de eigenaar

1. **D-40 paginering:** A pagina's van 48 (`?pagina=N`, aanbevolen), B "meer laden",
   of C zoals nu?
2. **FAQPage-markup (S-10):** Google toont sinds mei 2026 geen FAQ-resultaten meer.
   Aanbeveling: niet bouwen.
3. **Bedrijfsfeiten (S-05/S-08):** zijn er echte profielen voor `sameAs`; een
   telefoonnummer of openingstijden die publiek mogen; mag "eenmanszaak" in de
   definitie?
4. **AI-crawlers (S-13):** alles blijven toestaan?

**Beantwoord door de gebruiker (2026-12-12):** 1 pagina's van 48 (D-40, optie A),
stap 11 gaat dus door; 2 geen FAQPage-markup; 3 alleen de rechtsvorm
"eenmanszaak" erbij, geen telefoon, geen `sameAs`; 4 AI-crawlers blijven alles mogen
lezen (geen wijziging in `robots.ts`).

## Implementatieplan

| Stap | Bestand | Wijziging |
|---|---|---|
| 1 | `src/app/[lang]/not-found.tsx`, `messages/` | S-01 eigen titel en omschrijving |
| 2 | `Listing.tsx`, `CategoryPage.tsx`, `zoeken/page.tsx`, `messages/` | S-02 h2-sectiekop, kaarten h3 |
| 3 | `[category]/page.tsx`, subcategoriepagina, `messages/` | S-03 `metaDescription` per pagina |
| 4 | `src/lib/company-facts.ts` (nieuw), `llms.ts`, `zo-werkt-wonzo/page.tsx` | S-06 één bron |
| 5 | `src/lib/structured-data.ts` | S-05 `hasMerchantReturnPolicy`, `contactPoint` |
| 6 | `src/lib/llms.ts` | S-07 subcategorieën, vraag-antwoordonderwerpen |
| 7 | `zo-werkt-wonzo/page.tsx`, `retour/page.tsx`, `messages/` | S-08 definitie, S-09 vraagkoppen |
| 8 | `src/lib/seo.ts`, zoeken/winkelwagen/afrekenen | S-11 `noindex`-optie |
| 9 | `tests/unit/` | tests S-01, S-03, S-05, S-06, S-07, S-11, S-12 |
| 10 | `tests/e2e/shop.spec.ts` | koppen op `/wonen` (≤ 4 h2), 404-titel |
| 11 | `src/lib/catalog/query.ts`, `Listing.tsx`, metadata | S-04 alleen bij D-40 = A |
| 12 | `docs/DECISIONS.md`, `docs/SCHERMEN.md` | antwoorden en paginering vastleggen |

## Componenten en routes

```mermaid
graph TD
  cat[lang/category/page.tsx] --> cp[catalog/CategoryPage.tsx] --> listing[catalog/Listing.tsx] --> grid[ProductGrid/ProductCard]
  search[lang/zoeken/page.tsx] --> listing
  nf[lang/not-found.tsx] --> msgs[messages]
  how[lang/zo-werkt-wonzo] --> facts[lib/company-facts.ts]
  llms[app/llms.txt] --> llmslib[lib/llms.ts] --> facts
  layout[lang/layout.tsx] --> sd[lib/structured-data.ts] --> facts
  seo[lib/seo.ts] --> search
```

## Risico's en rollback

- Kopwijziging raakt de WZ-1-test: die moet groen blijven (h1 → h2 → h3).
- Paginering verandert URL's met parameters, niet de bestaande adressen; pagina 1
  blijft het pad zonder parameter. Geen redirects nodig.
- Omschrijvingen en definitie zijn inhoud: de eigenaar ziet ze in de review.
- Rollback: alleen code en teksten, geen migratie; `git revert`.

## Testaanpak

Unit (Vitest) per S-item zoals hierboven; e2e (Playwright) voor koppen, 404 en
eventueel paginering; axe blijft 0 overtredingen. Handmatig door de eigenaar: Rich
Results Test op home en een productpagina, en na livegang Search Console/Bing
(403-controle, sitemap indienen). Geen requests naar wonzo.nl door Claude vóór GATE 4.

## Eigenaarsacties (geen code, buiten deze story)

1. Search Console en Bing Webmaster Tools: "Live URL testen" op `/`, `/wonen` en een
   product; zo nodig de botbescherming in hPanel aanpassen. Gaat voor al het andere.
2. `INDEXNOW_KEY` instellen (D-39).
3. CSP afdwingen en kortere productadressen bevestigen (D-39).
4. Productnamen en -inleidingen invullen in `/beheer/productteksten` (D-07).

## Status gates

- [x] GATE 1 plan (GO gebruiker, 2026-12-12)
- [x] GATE 2 testresultaat (GO gebruiker, 2026-12-12; teksten akkoord)
- [x] GATE 3 commit (GO gebruiker, 2026-12-12); push nog niet gevraagd
- [ ] GATE 4 uitrol (gebruiker) en live gecontroleerd
