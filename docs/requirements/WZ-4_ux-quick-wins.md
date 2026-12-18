# WZ-4 — UX-quick wins uit de audit

Plan volgens `docs/WERKWIJZE.md`. Bron: `WZ-3_ux-audit.md` (§ 5, § 6 en § 7),
analyse van de Analyst op `main` (`42144b7`, 2026-12-18).

## Doel

De kleine verbeteringen uit de UX-audit bouwen waarvoor de eigenaar niets
hoeft te beslissen: minder scrollen op de productpagina, sneller sorteren, een
koopgids die op een telefoon te vergelijken is, betaalmethodes eerder in beeld
en duidelijkere filters. Zonder verlies aan SEO, AEO, GEO of toegankelijkheid.

## Acceptatiecriteria

- [ ] **S-4** Op 375 px staan de miniaturen in één rij, die horizontaal te scrollen is (`scroll-snap`). De rij is met het toetsenbord bereikbaar en heeft een naam, en de ring van de gekozen miniatuur wordt niet afgeknipt. Vanaf `md` blijft het zoals nu. De lightbox (`<dialog>`) werkt zoals voorheen.
- [ ] **S-5** Er is een eigen formulier "Sorteren" buiten het filterblok, op mobiel en desktop:
  - het werkt zonder JavaScript en verstuurt niets bij een wijziging (3.2.2);
  - de actieve filters (`q`, `brand`, `min`, `max`) gaan als verborgen velden mee, en het filterformulier stuurt `sort` als verborgen veld mee;
  - `name="sort"` komt per formulier één keer voor;
  - de `<select>` heeft een expliciete achtergrond- en tekstkleur;
  - D-40 blijft gelden: een gesorteerde variant is `noindex,follow` met de gewone canonical.
- [ ] **S-6** De tabel in de koopgids:
  - de eerste kolom blijft staan tijdens het scrollen (`sticky start-0`) en heeft een achtergrond en een begrensde breedte;
  - een rand of schaduw geeft aan dat er meer is;
  - boven de tabel staat een zichtbare regel "Schuif opzij voor afmetingen, prijs en levertijd" (NL en EN);
  - het blijft een echte `<table>`, en een link in de tabel is minstens 24 px hoog.
- [ ] **S-7** De betaalmethodes staan met de officiële logo's (iDEAL | Wero, Apple Pay, Google Pay; gebruiker 2026-12-18) plus de tekst "iDEAL, Apple Pay, Google Pay of creditcard" onder de knop "Afrekenen" in de winkelwagen en in de voettekst, en als tekst in een kort blok "Betalen" op `/zo-werkt-wonzo`, met `FACTS_UPDATED` bijgewerkt.
  - De logo's komen onbewerkt uit `C:\Users\Roksess99\CarO\caro\public\betaalmethodes` naar `public/brand/betaalmethodes/`, met een `LEESMIJ.md` over herkomst en merkregels: niet aanpassen, alle logo's even hoog, vrije ruimte, geen tegel of rand.
  - Elk logo heeft een `alt` met de naam van de methode. De tekst komt uit `messages/`.
  - Geen kaartmerken: Visa en Mastercard vragen een eigen akkoord, dus "creditcard" blijft tekst.
- [ ] **G-1** Op de productpagina staat het koopblok in de DOM vóór de eigen inleiding, op alle breedtes. De inleiding blijft in de eerste HTML, en de koppen zakken nog één niveau per keer.
- [ ] **UX-08** In het donkere thema krijgen de gekozen subcategoriepil en de huidige pagina een rand van 2 px in `--foreground` (minstens 3:1 tegen de pagina), zonder nieuwe kleur. Met een regel in `tests/unit/theme.test.ts`.
- [ ] **S-8** Het merkfilter toont de 8 merken met de meeste artikelen (bij gelijk aantal alfabetisch). Gekozen merken staan altijd zichtbaar. De rest staat achter `<details>` "Toon nog n merken" (n = aantal verborgen merken; lead 2026-12-18, na de review: preciezer dan "Toon alle merken (n)"), met een uniek id per formulier. Verstuurd zonder JS blijven alle selectievakjes werken.
- [ ] **S-9** De productnaam in de winkelwagenregel is ook in rust onderstreept (`underline decoration-1`) en is minstens 24 px hoog (WCAG 2.5.8).
- [ ] **UX-14** Onder de prijsvelden staat een vaste hint ("Hele euro's, bijvoorbeeld 25"), gekoppeld met `aria-describedby`. Een genegeerde `min` of `max`, of een `min` boven de `max`, geeft een zichtbare melding op de resultaatpagina. De logica staat in een aparte pure functie in `src/lib/catalog/query.ts`, met een unit-test. Het type `ListingQuery` verandert niet.
- [ ] **Algemeen**
  - axe A/AA geeft 0 overtredingen op de gewijzigde pagina's, licht en donker, op 375 en 1280 px.
  - `h1`, canonical, robots en JSON-LD zijn per pagina gelijk aan vóór de wijziging.
  - NL en EN hebben dezelfde sleutels; kleinste tekst 14 px.
  - De e2e-test met een gevulde winkelwagen (UX-01) blijft groen.

## Analyse (samenvatting van de Analyst)

Alle punten zijn open op `main`:
- `ProductGallery.tsx:60` gebruikt `flex-wrap`, dus 6 foto's geven twee rijen.
- Sorteren zit in het filterformulier (`Listing.tsx:61-80`). Op mobiel staat dat achter "Filters".
- De gidstabel (`GuidePage.tsx:63-64`) is `min-w-xl` zonder sticky kolom of hint.
- Betaalmethodes staan nergens als tekst, alleen in de infobalk vanaf `sm` en op afrekenen.
- Het merkfilter toont alle merken alfabetisch (`brandFacet`).
- De naam in de winkelwagen heeft alleen `hover:underline` (`CartView.tsx:241`).
- `parseListingQuery` negeert ongeldige prijzen zonder melding.

Aandachtspunten:
- Twee formulieren mogen `sort` niet allebei als veld hebben.
- `brandFacet` wordt ook in `catalog.test.ts` gebruikt: pas de weergave aan, niet de functie.
- De desktop- en mobiele filters gebruiken dezelfde `form(id)`.
- De mock heeft 20 producten, met hoogstens 3 per subcategorie.

## Raakt (invarianten en regels)

- `.claude/rules/frontend.md`:
  - `<select>` heeft een expliciete achtergrond- en tekstkleur;
  - logische eigenschappen (`start-`, `ms-`);
  - teksten in `messages/` in beide talen;
  - `src/components/` kent geen I/O.
- Punt 3 van § Vertrouwen in `docs/SCHERMEN.md` vraagt logo's: komen er met S-7 (iDEAL | Wero, Apple Pay, Google Pay); creditcard als tekst.
- D-05 (methodes), D-28 (WCAG 2.2 AA), D-35 (geen nep-urgentie), D-38 (gids), D-40 (paginering en `noindex`).
- Geen geld, orders, betalingen of database.

## Besluit en afgewezen opties (met reden)

- **S-4 scrollende rij**, niet "+3" afkappen: de audit stelt `scroll-snap` voor, en elke foto blijft met één tik bereikbaar.
- **S-5 eigen formulier** (keuze van de lead): `sort` staat alleen als veld in het sorteerformulier; het filterformulier stuurt hem verborgen mee.
  - Verworpen: versturen bij een wijziging (3.2.2).
  - Verworpen: een JS-only dropdown (moet zonder JS werken).
- **S-7 logo's én tekst** (gebruiker 2026-12-18): logo's uit de officiële kits, onbewerkt; de tekst blijft voor creditcard en voor citeerbaarheid (AEO).
- **S-8 weergave, niet `brandFacet`**: de functie en de test blijven gelijk, de volgorde op aantal gebeurt in de weergave.
- **UX-14 aparte functie** in plaats van een nieuw veld in `ListingQuery`: dat type wordt overal gebruikt, en `toEqual`-tests zouden breken.
- **Niet in deze story:**
  - UX-04 (kop in één rij, O-3);
  - UX-10 (productteksten, redactie);
  - UX-11 (O-4);
  - UX-16 (O-6).

## Open vragen voor de gebruiker of de eigenaar

Beantwoord door de gebruiker (2026-12-18): S-7 met logo's (map aangeleverd), G-1 ja, UX-08 ja.

## Implementatieplan

| Stap | Bestand | Wijziging |
|---|---|---|
| 1 | `src/components/catalog/ProductGallery.tsx` | S-4: miniaturen `flex-nowrap overflow-x-auto snap-x` onder `md`, padding voor de ring, scrollgebied met naam en `tabIndex` |
| 2 | `src/components/catalog/Listing.tsx` | S-5: eigen sorteerformulier met verborgen filtervelden; `sort` verborgen in het filterformulier. S-8: merken op aantal, 8 zichtbaar plus gekozen, `<details>` voor de rest. UX-14: hint en melding |
| 3 | `src/lib/catalog/query.ts` | UX-14: pure functie `listingQueryProblems(searchParams)` → `("min" \| "max" \| "range")[]` |
| 4 | `src/components/catalog/GuidePage.tsx` | S-6: sticky eerste kolom, randhint, regel boven de tabel |
| 5 | `src/components/cart/CartView.tsx` | S-7: methodes onder de knop. S-9: onderstreping in rust |
| 6 | `src/components/layout/Footer.tsx` | S-7: methodes in de voettekst |
| 7 | `src/app/[lang]/zo-werkt-wonzo/page.tsx`, `src/lib/company-facts` (`FACTS_UPDATED`) | S-7: blok "Betalen" |
| 8 | `messages/nl.json`, `messages/en.json` | Nieuwe sleutels: `listing.sort*`, `listing.moreBrands`, `listing.priceHint`, `listing.priceIgnored`, `guides.scrollHint`, `payment.methods`, `howItWorks.pay*` |
| 9 | `tests/unit/catalog.test.ts` (of een nieuw bestand) | Unit-test van `listingQueryProblems` |
| 9b | `public/brand/betaalmethodes/` (nieuw), `src/app/[lang]/product/[slug]/page.tsx`, `CategoryPage.tsx`, `Pagination.tsx`, `globals.css`, `tests/unit/theme.test.ts` | S-7 logo's; G-1 DOM-volgorde; UX-08 rand in het donker |
| 10 | `tests/e2e/shop.spec.ts`, `tests/e2e/pagination.spec.ts` | e2e: sorteren zonder het filterblok te openen (filters blijven behouden), miniaturen in één rij op 375 px, hint in de koopgids, betaalmethodes in de winkelwagen, axe |

## Componenten en routes

```mermaid
graph TD
  cat[src/app/lang/category/...] --> listing[Listing.tsx]
  listing --> query[lib/catalog/query.ts]
  product[src/app/lang/product/slug/page.tsx] --> gallery[ProductGallery.tsx]
  guide[src/app/lang/gids/...] --> guidepage[GuidePage.tsx]
  cart[src/app/lang/winkelwagen] --> cartview[CartView.tsx]
  layout[layout] --> footer[Footer.tsx]
  how[zo-werkt-wonzo/page.tsx]
```

## Risico's en rollback

- **Twee formulieren:** een filter kan verloren gaan bij sorteren, of andersom. Een e2e-test dekt beide richtingen.
- **Sticky kolom** te breed op 343 px: begrensde breedte, gecontroleerd met een schermafbeelding.
- **Scrollende miniaturen** en de lightbox: focus en toetsenbord worden getest met de bestaande e2e.
- **Rollback:** alleen UI en teksten, zonder data of database. De PR terugdraaien is genoeg.

## Testaanpak

- **Unit:** `listingQueryProblems` met geldig, tekst, decimaal, `min > max` en leeg.
- **e2e (Playwright, mock):**
  - de nieuwe gevallen hierboven;
  - de bestaande suites;
  - axe licht en donker op categorie, product, gids en winkelwagen.
- **Handmatig:** schermafbeeldingen op 375 en 1280 px. De Tester meet de baseline vóór de bouw.
- Geen `pnpm build`; de e2e-run bouwt een productiebuild.

## Status gates

- [x] GATE 1 plan (GO gebruiker 2026-12-18)
- [ ] GATE 2 testresultaat (na-meting in `WZ-4_testrapport.md`)
- [ ] GATE 3 commit en push
- [ ] GATE 4 uitrol (gebruiker) en live gecontroleerd
