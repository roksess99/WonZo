# WZ-1 — Report-out: UI, UX en toegankelijkheid van de winkel

- **Branch:** `feature/wz-1-ux-toegankelijkheid`, basis `6c7c0ba` (main)
- **Datum:** 2026-12-12
- **Status:** gereed voor commit. GATE 3 (commit en push) en GATE 4 (uitrol) zijn nog niet gedaan.
- **Bronnen:** `WZ-1_ui-ux-toegankelijkheid.md` (plan, met antwoorden van de gebruiker), `WZ-1_ux-spec.md`, `WZ-1_testrapport.md`, en de statuslijst van de sessie (`git status`). `git diff main --stat` is niet uitgevoerd; zie § 9.

Claimlabels: `GEMETEN 2026-12-12` bij een meting. Alles zonder dat label is een plan, een keuze of een aanname.

---

## 1. Samenvatting

De winkel is toegankelijker gemaakt op de punten die de UX-audit als P1 aanmerkte: focus op de productkaart, kopniveaus, labels van 14 px, een slanke kop op afrekenen, foutmeldingen die bij het veld staan, en aantalknoppen die uitleg geven. Daarnaast zijn er P2- en P3-verbeteringen volgens het plan. Er is een geautomatiseerde test-suite toegevoegd (Playwright en axe). De P1-punten en het 320 px-probleem zijn met tests gemeten. De P2- en P3-punten zijn niet afzonderlijk gemeten. Schermlezertests, 200 %-zoom en snelheidsmetingen zijn niet uitgevoerd (§ 5).

---

## 2. Wat er veranderd is voor de klant

| Scherm | Verandering | Bewijs |
|---|---|---|
| Alle pagina's, kop | Onder 360 px toont de themaknop alleen een icoon. Het woord blijft de naam voor schermlezers. | Keuze gebruiker; e2e `reflow at 320px` |
| Alle pagina's, kop | Kop compacter op mobiel (P2-8): infobalk mag één regel, huidige categorie krijgt een onderstreping en `aria-current`. | Plan stap 13; niet per item gemeten |
| Alle pagina's, labels | Labels 14 px in plaats van 13 px (P1-3). | `GEMETEN` via ui-guard (≥ 14 px) |
| Startpagina, categorie, zoeken | Focusring om de héle productkaart (P1-1). | `GEMETEN` e2e en Tab |
| Categorie, zoeken | Productnamen zijn h2 onder de h1, zodat de kopvolgorde niet springt (P1-5). Home houdt zijn h2-secties. | `GEMETEN` e2e |
| Categorie | Lege categorie heeft een link naar verder zoeken (P2-5). | Plan stap 11; niet gemeten |
| Productpagina | "Tijdelijk uitverkocht" is een h2 (24 px) in plaats van een ongestylde kop (P1-2). | `GEMETEN` ui-guard |
| Productpagina | Aantalknoppen blijven bereikbaar op de minimum- en maximumwaarde. Een klik geeft een uitleg zonder het aantal te wijzigen (P1-7). | `GEMETEN` e2e |
| Productpagina | Koopblok: knop over de volle breedte, aantal eronder (P2-7, volgens SCHERMEN). | Plan stap 12; niet gemeten |
| Productpagina | Plaatsaanduiding van het zoekveld heeft een leesbaar contrast (P2-10). | Plan stap 13; niet gemeten (AANNAME) |
| Winkelwagen | Aantalkiezer met uitleg die verwijst naar de prullenbak (P1-7, tekst `cart.minReached`). | `GEMETEN` e2e |
| Winkelwagen | Code-invoer: focus blijft op een bestaand element, en een afwijzing krijgt een icoon en `role="alert"` (P1-6c, P2-2). | Plan stap 8; niet gemeten |
| Afrekenen | Slanke kop: alleen logo, taal en thema. Geen categorieën, zoekveld of winkelwagenlink (P1-4). Voettekst blijft volledig. | `GEMETEN` e2e, NL en EN |
| Afrekenen | Eén serverfout geeft een zichtbare samenvatting met link naar het veld (P1-6a). | Plan stap 6; niet gemeten |
| Afrekenen | "Alle velden zijn verplicht" boven het formulier. Laden als skelet. Telefoonhint verduidelijkt; het veld blijft verplicht (P2-6). | Plan stap 6; niet gemeten |
| Afrekenen | Bij de verzendknop staat de 30-minutenzin, zonder afteller (P2-3, Q6). De knop heeft `aria-describedby`. | Plan stap 6; niet gemeten |
| Afrekenen | Bij bezig-zijn is de knop geblokkeerd met de tekst "We werken je totaal bij…" (P2-4). | Plan stap 6; niet gemeten |
| Afrekenen | Op mobiel een inklapbaar overzicht "Je bestelling · totaal" boven het formulier (P2-9). | Plan stap 6; niet gemeten |
| Afrekenen, samenvatting | De link in de foutsamenvatting zet de focus in het veld (P3-3). | Plan stap 6; niet gemeten |
| Beoordelen | Fout per veld, met `aria-invalid` en `aria-describedby`; focus naar het eerste foute veld (P1-6b). | Plan stap 7; niet gemeten |
| Beoordelen | Sterren als ★ en ☆, zodat de keuze ook zonder kleur zichtbaar is (P3-1). | Plan stap 7; niet gemeten |
| Bestelling, annuleren | Focus op "Nee, behouden". Focus terug naar de knop na sluiten (P3-6, P2-2). | Plan stap 10; niet gemeten |
| Foutpagina's | Nieuwe `global-error.tsx` met eigen `lang`, één actie, NL en EN (P3-2). | Plan stap 14; niet gemeten |
| Teksten | Nieuwe sleutels in `messages/nl.json` en `en.json`. Aantal per taal: 590 → 598. | `GEMETEN` check-messages |

Geen wijzigingen in `src/lib/` (prijzen, bestellingen, betalingen, status). Dat blijkt uit de statuslijst.

---

## 3. Keuzes van de gebruiker (2026-12-12)

| Vraag | Keuze |
|---|---|
| Q1 | Labels 14 px (`text-label` 14/16). `globals.css` en `docs/BRAND.md` zeggen nu allebei 14 px; `ui-guard.test.ts` eist minstens 14 px (lead, nagekeken). |
| Q2 | Afrekenen met slanke kop. De statuspagina houdt de gewone kop. |
| Q3 | Playwright 1.65.2 en axe 4.14.1 toegevoegd. Exact zo in `package.json` (devDependencies), vastgelegd bij D-17 (lead, nagekeken). |
| Q6 | Melding van 30 minuten bij de knop op afrekenen, zonder afteller. |
| Q9, Q10 | Merk blijft op de productkaart. Koopblok volgens SCHERMEN (knop volle breedte, aantal eronder). |
| Voorwaardelijke stappen 4, 5, 12, 17 | Alle vier doorgevoerd. |
| Keuze bij GATE 2 | Onder 360 px alleen het icoon van de themaknop (`max-[359px]:sr-only`). |

Uit het plan, goedgekeurd bij GATE 1:
- Geen `loading.tsx` op de productpagina. De pagina beslist over 404 en 308, en een laadscherm zou die als 200 versturen.
- Geen `aria-pressed` op de themaknop. De naam zegt de actie al.
- Geen vaste balk onderaan op mobiel (Q8).
- "Tijdelijk uitverkocht" als `text-h2` (Q4). Geen nieuw token.
- Buiten WZ-1: postcode-opzoeking (Q5), btw-bedrag (Q11, D-15). Telefoonveld blijft verplicht; alleen de hinttekst verandert (Q7).

De antwoorden staan bij D-17 en in het beslislog van `docs/DECISIONS.md` (2026-12-12); geen beslissing is op `DECIDED` gezet (lead, nagekeken).

---

## 4. Checks (GEMETEN 2026-12-12)

| Check | Baseline (vóór wijziging) | Na-meting | Na herstel 320 px |
|---|---|---|---|
| `pnpm lint` | geen fouten | geen fouten | geen fouten |
| `pnpm typecheck` | geen fouten | geen fouten | geen fouten |
| `pnpm test` | 31 bestanden, 387 geslaagd | 32 bestanden, 392 geslaagd | 392 geslaagd, 0 gefaald |
| check-messages | PASS, 590 sleutels per taal | PASS, 598 sleutels per taal | — |
| `pnpm test:e2e` | — | 21 geslaagd, 1 overgeslagen | 33 geslaagd, 1 overgeslagen, 0 gefaald |
| axe A/AA | — | 0 overtredingen op home, categorie, zoeken, afrekenen, product, winkelwagen | — |
| `pnpm audit` | geen kwetsbaarheden; D-37 (braces) kwam niet terug | geen kwetsbaarheden | — |
| validate-template | — | PASS | — |
| Build | niet gedraaid | `next build --webpack` naar `.next-e2e`: OK | — |

- **Mutatietest:** met `focus-visible:outline-none` op de kaartlink en `text-h3` op de productpagina faalden 3 ui-guard-tests (389 van 392 geslaagd). De tests vangen dus de regressie.
- **320 px:** vóór het herstel had de kop een breedte van 372 px op home, categorie, zoeken, product en winkelwagen (op afrekenen 320 px). Na het herstel slagen de reflow-tests op alle zes pagina's. De categorierij scrolt bewust horizontaal.
- **Toetsenbord:** de e2e-toetsenbordtest draait alleen op desktop. De overige e2e-tests gelden voor beide projecten (niet vastgelegd welke projecten er zijn).

---

## 5. Niet uitgevoerd en niet vastgelegd

**Niet uitgevoerd:**
- Schermlezer NVDA (Windows) en VoiceOver (iOS): afrekenen, beoordelen, ThemeToggle (P3-4).
- 200 % zoom. Alleen 320 px is gemeten.
- LCP en CLS onder nagebootste 4G (spec § 11.6, AANNAME).
- Handmatige toetsenbordronde op winkelwagen en het volledige product-naar-winkelwagenpad. De e2e-trechter dekt het grootste deel.
- Foutpaden van het afrekenformulier met serverfouten (400, veldfouten). Lokaal is geen database en geen Mollie beschikbaar, dus die staan niet in e2e.

**Niet vastgelegd in de bronnen:**
- Afzonderlijke meting van de P2- en P3-items, behalve P3-7 (ui-guard) en het 320 px-herstel. Dat geldt ook voor P2-9 op de winkelwagen, P2-2, P3-6 en P3-2.
- Of axe ook in het donkere thema en op 360 px is gedraaid. Het testrapport noemt alleen de zes pagina's.
- Focus na sluiten van de galerij met een klik op de achtergrond (spec § 14).
- Donker thema: de kleuren zijn niet door de eigenaar goedgekeurd (D-33, OPEN). Contrast is gemeten voor de tokens (spec § 10).
- De sectie "Regressie / Conventiecheck / Restgevallen" in het testrapport is nog leeg ("Volgt bij de na-meting").

---

## 6. Afwijkingen van het plan

- **`next.config.mjs`** is gewijzigd (`distDir` via `NEXT_DIST_DIR`). Het plan noemt dit bestand niet. Reden (commentaar in het bestand): de browsertests starten een eigen server naast een `pnpm dev`, en twee servers kunnen niet één bouwmap delen. Zonder de variabele blijft het `.next`, dus productie verandert niet. Daarbij staan `.next-e2e/types` in `tsconfig.json`, zodat een testrun dat bestand niet meer herschrijft.
- **E2E op een productiebouw:** `next build --webpack` naar `.next-e2e`, daarna start op poort 3100. Het plan noemde dit niet. Het plan wil de bouw "los gecontroleerd", en dat past hierbij.
- **Plan stap 2** noemde `CategoryPage`, `zoeken/page.tsx`, de home en `GuidePage`. Die hoefden niet te veranderen: het kopniveau zit in `ProductGrid.tsx` en `Listing.tsx` (h2 onder de h1 op categorie en zoeken, h3 onder een h2-sectie op home en gids). P1-5 is gemeten als vervuld.
- **Plan stap 6 P2-9** voor de winkelwagen (totaal bovenaan) noemt `CartView.tsx`. Niet gewijzigd: de spec (P2-9) noemt voor de winkelwagen het bestaande overzicht genoeg; het ingeklapte overzicht met totaal is alleen op afrekenen gebouwd.

---

## 7. Restpunten

- **`reviews.errorEmpty`** is ongebruikt (gemeld door de Engineer).
- **`error.tsx` en `global-error.tsx`** bundelen beide talen in de clientbundel. Impact niet gemeten (plan P3-2, eerste helft).
- **Engelse telefoonhint** gebruikt "carrier", de rest van de winkel "courier" (gemeld door de Engineer; een kleine tekstkeuze voor de eigenaar).
- **30-minutenmelding (Q6):** of WCAG 2.2.1 hierop van toepassing is, blijft AANNAME. Voorlegging bij de adviseur.
- **Donker thema (D-33):** de eigenaar keurt de kleuren nog goed.
- **CI:** het CI-platform is nog OPEN (D-17). Of e2e erin draait, is niet vastgelegd.
- **Buiten WZ-1:** postcode-opzoeking (Q5), btw-bedrag in het totaal (Q11, D-15), vervanging van `error.tsx`-bundel (als de meting er reden toe geeft).
- **braces (D-37):** `pnpm audit` meldt niets meer, maar braces is nog 3.0.3: er is geen gerepareerde versie. D-37 blijft open; waarom de melding verdween, is niet uitgezocht.
- **WZ-2 (SEO, AEO, GEO)** volgt na deze story. De kopniveaus van de kaarten raken dat werk.

---

## 8. Vervolgstappen

1. Vóór commit: controleren of de antwoorden van de gebruiker (§ 3) als regel in `docs/DECISIONS.md` staan, met de woorden van de gebruiker en de datum. De status zet Claude niet op `DECIDED`.
2. Commit en push pas na GO (GATE 3).
3. Uitrol door de gebruiker, en daarna controleren op wonzo.nl (GATE 4).
4. Handmatige tests uit § 5 uitvoeren of opnemen als restpunt.

---

## 9. Checklist voor de eigenaar na de uitrol

1. **Schermlezer** (NVDA op Windows of VoiceOver op iPhone):
   - Afrekenen: een fout bij een veld en de foutsamenvatting worden voorgelezen. De 30-minutenzin staat bij de knop.
   - Product en winkelwagen: de aantalgrens wordt voorgelezen met de uitleg.
   - Beoordelen: fout per veld, sterren worden voorgelezen.
2. **Telefoon (360 px):** home, categorie, product, winkelwagen en afrekenen. Geen zijwaartse scroll (behalve de categorierij). De themaknop toont alleen een icoon. Op afrekenen is het totaal zichtbaar via "Je bestelling".
3. **Donker thema:** de kleuren goedkeuren in de browser (D-33), in NL en EN.
4. **Afrekenen, live:** de kop is slank op `/afrekenen` en `/en/checkout`. Op de statuspagina is de gewone kop er nog.

---

## 10. Niet beschikbaar bij het schrijven

- **`git diff main --stat`** is niet uitgevoerd: er was geen shell-tool. De lijst van gewijzigde en nieuwe bestanden komt uit de statuslijst van de sessie. Die is een momentopname van het begin van de sessie en kan verouderd zijn.
- **Implementatierapport** is niet in de bronnen. De status per P2- en P3-item is daarom niet bevestigd.
- Voor de volledige bestandslijst: `git diff main --stat` en `git status --short` opnieuw draaien.

### Gewijzigde bestanden (statuslijst, begin van de sessie)

Gewijzigd: `.gitignore`, `docs/BRAND.md`, `docs/DECISIONS.md`, `docs/SCHERMEN.md`, `eslint.config.mjs`, `messages/en.json`, `messages/nl.json`, `next.config.mjs`, `package.json`, `pnpm-lock.yaml`, `src/app/[lang]/afrekenen/page.tsx`, `src/app/[lang]/layout.tsx`, `src/app/[lang]/product/[slug]/page.tsx`, `src/app/globals.css`, `src/components/cart/AddToCart.tsx`, `src/components/cart/CodeField.tsx`, `src/components/cart/QuantityStepper.tsx`, `src/components/catalog/Listing.tsx`, `src/components/catalog/ProductCard.tsx`, `src/components/catalog/ProductGrid.tsx`, `src/components/checkout/CheckoutView.tsx`, `src/components/checkout/OrderActions.tsx`, `src/components/layout/Header.tsx`, `src/components/layout/ThemeToggle.tsx`, `src/components/reviews/ReviewForm.tsx`, `tsconfig.json`, `vitest.config.ts`.

Nieuw: `docs/requirements/WZ-1_testrapport.md`, `docs/requirements/WZ-1_ui-ux-toegankelijkheid.md`, `docs/requirements/WZ-1_ux-spec.md`, `playwright.config.ts`, `src/app/global-error.tsx`, `src/components/layout/CategoryNav.tsx`, `src/components/layout/HeaderGate.tsx`, `tests/e2e/`, `tests/unit/ui-guard.test.ts`.
