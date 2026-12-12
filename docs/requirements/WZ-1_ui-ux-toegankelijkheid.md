# WZ-1 — UI, UX en toegankelijkheid van de winkel

Plan volgens `docs/WERKWIJZE.md`. Ontwerpspec: `WZ-1_ux-spec.md` (zelfde map); de
item-id's (P1-1 …) verwijzen daarnaar. Beheerpaneel buiten scope. SEO, AEO en GEO
volgen in WZ-2, na deze story.

## Doel

Een klant komt zonder verrassing van product naar betaling — met toetsenbord,
schermlezer, zoom en een duim op 360 px — volgens WCAG 2.2 AA (D-28),
`docs/SCHERMEN.md` en `docs/ACCESSIBILITY.md`.

## Acceptatiecriteria

- [ ] Alle P1-criteria uit de spec (§ 5) vervuld, NL en EN, licht en donker
      (P1-3 en P1-4 volgens het antwoord op de open vragen).
- [ ] De gekozen P2-items (§ 6) en P3-1, P3-2 (`global-error.tsx`), P3-3, P3-6, P3-7
      vervuld volgens hun criterium.
- [ ] Toetsenbordronde home → categorie → product → winkelwagen → afrekenen zonder
      val, focus altijd zichtbaar en nooit kwijt (spec § 11.2).
- [ ] Geen sprong in kopniveaus op pagina's met een productraster (P1-5).
- [ ] Nieuwe broncodetests (P3-7) falen als P1-1 of P1-2 wordt teruggedraaid.
- [ ] `pnpm lint`, `pnpm typecheck`, `pnpm test` groen; bouw los gecontroleerd
      (niet `pnpm build`, `docs/WERKWIJZE.md`); `pnpm audit` alleen als
      `package.json` verandert (D-37 blijft gemeld).
- [ ] Alle nieuwe teksten in `messages/nl.json` én `en.json`.

## Analyse (samenvatting)

Analyst en UX/UI Designer (spec § 2): de basis is sterk — skip-link, landmarks,
globale focusring, 44 px-doelen, reduced-motion, live-regio's, contrasttest per
thema, native `<dialog>`. Echte gaten (GEMETEN 2026-12-12 in code, P1-1 en P1-2 door de lead
nagekeken): kaartfocus, ontbrekend `text-h3`, 13 px-labels, volle kop op afrekenen,
h1 → h3 op categorie en zoeken, foutkoppeling in ReviewForm/CodeField en bij één
serverfout, stille `disabled` in de aantalkiezer, focusverlies na sluiten van een
paneel, 30-minutenmelding ontbreekt op afrekenen, geen e2e- of axe-tests.
Contrast is doorgerekend en voldoet (placeholder niet gemeten).

## Raakt (invarianten en regels)

- `.claude/rules/frontend.md` (tokens, laden, toegankelijkheid), `docs/BRAND.md`,
  `docs/SCHERMEN.md`, `docs/ACCESSIBILITY.md`.
- D-28 (WCAG 2.2 AA), D-33 (donker thema: geen nieuwe kleuren), D-35 (geen
  nep-urgentie: geen afteller), D-22 (30 minuten), D-17 (Playwright), D-32 (NL/EN).
- Geld: P2-4 voegt alleen een clientbewaking tegen dubbel klikken toe; de
  server-side idempotentie (`docs/IDEMPOTENCY.md`) verandert niet. Geen bedrag,
  status of order-logica wijzigt.
- Layout/kop raakt alle routes en de CSP-nonce (D-39): niet aan `src/proxy.ts`.

## Besluit en afgewezen opties

- **Geen `loading.tsx` bij de productpagina**: de pagina beslist uit data over 404
  en 308; een laadscherm erboven verstuurt die als 200 (`frontend.md`).
- **Geen `aria-pressed` op de themaknop**: de naam zegt de actie al.
- **Kopniveau van de kaart als eigenschap** (h2 op categorie/zoeken, h3 onder een
  h2-sectie), niet een verborgen h2.
- **Uitverkocht-kop `text-h2`**, geen nieuw token (spec Q4; voorkeur ontwerper).
- **Geen vaste balk onderaan op mobiel** (Q8); wel een ingeklapt overzicht met totaal
  bovenaan op afrekenen (P2-9).
- **Buiten WZ-1:** adres uit postcode (Q5, externe dienst), btw-bedrag (Q11, D-15),
  telefoonplicht wijzigen (Q7: alleen de hinttekst wordt duidelijker),
  `error.tsx`-bundel (P3-2 eerste helft: eerst meten).

## Open vragen voor de gebruiker of de eigenaar

1. **Q1** — `text-label` 13 px (BRAND) of 14 px (SCHERMEN)? Voorstel 14 px.
2. **Q2** — Afrekenen met slanke kop (logo, taal, thema; geen categorieën, zoeken,
   infobalk, winkelwagenlink)? Statuspagina houdt de gewone kop. Voorstel ja.
3. **Q3** — Playwright en `@axe-core/playwright` toevoegen (nieuwe dependencies)?
   Zonder: handmatige controle plus broncodetests (P3-7).
4. **Q9/Q10** — Kaart: merk laten staan (SCHERMEN aanpassen)? Koopblok: knop volle
   breedte met aantal eronder (SCHERMEN)? Voorstel: allebei ja.
5. **Q6** — 30-minutenmelding bij de knop op afrekenen, zonder afteller: genoeg?
   Voorstel ja (P2-3).

De antwoorden gaan als regel in `docs/DECISIONS.md` (Claude zet niets op `DECIDED`).

**Beantwoord door de gebruiker (2026-12-12):** Q1 14 px; Q2 slanke kop op afrekenen;
Q3 Playwright en `@axe-core/playwright` toevoegen (versies vóór installatie
voorleggen); Q9/Q10 merk blijft op de kaart, koopblok volgens SCHERMEN; Q6 melding bij
de knop zonder afteller. Alle voorwaardelijke stappen (4, 5, 12, 17) gaan dus door.

## Implementatieplan

| Stap | Bestand | Wijziging |
|---|---|---|
| 1 | `src/components/catalog/ProductCard.tsx` | Focusring om de hele kaart (patroon Hero, P1-1); kopniveau als eigenschap (P1-5) |
| 2 | `CategoryPage`, `Listing`, `zoeken/page.tsx`, home, `GuidePage` | Juiste kopniveau doorgeven (P1-5) |
| 3 | `src/app/[lang]/product/[slug]/page.tsx` | `text-h3` → `text-h2` (P1-2) |
| 4 | `src/app/globals.css`, `docs/BRAND.md` | `--text-label` 14/16 (alleen bij Q1 = 14) (P1-3) |
| 5 | `src/app/[lang]/layout.tsx`, `src/components/layout/Header.tsx` | Slanke kopvariant op afrekenen (alleen bij Q2 = ja) (P1-4) |
| 6 | `CheckoutView.tsx` | Eén serverfout: zichtbare samenvatting met link (P1-6a); samenvattinglink zet focus (P3-3); skelet bij laden, "alle velden verplicht", 30-minutenmelding bij de knop, `busy`-bewaking en -tekst, ingeklapt overzicht op mobiel (P2-3, P2-4, P2-6, P2-9) |
| 7 | `ReviewForm.tsx` | Fout per veld met `aria-invalid`/`aria-describedby`, focus naar eerste fout (P1-6b); sterren ★/☆ (P3-1) |
| 8 | `CodeField.tsx` | Focus na toepassen/verwijderen, afwijzing met icoon en `role="alert"` (P1-6c, P2-2) |
| 9 | `QuantityStepper.tsx` | `aria-disabled` met uitleg bij min/max (P1-7); fout voorgelezen (P2-1) |
| 10 | `OrderActions.tsx` | Focus terug na sluiten, focus op "Nee, behouden", bewaking `aria-disabled` (P2-2, P2-4, P3-6) |
| 11 | `Listing.tsx` | Lege categorie met link verder (P2-5) |
| 12 | `AddToCart.tsx` | Koopblok: knop volle breedte, aantal eronder (alleen bij Q10 = ja) (P2-7) |
| 13 | `Header.tsx` | `placeholder:text-muted`; `aria-current` + onderstreping op huidige categorie (P2-8, P2-10) |
| 14 | `src/app/global-error.tsx` | Nieuw, NL+EN, één actie (P3-2) |
| 15 | `messages/nl.json`, `messages/en.json` | Nieuwe sleutels uit spec § 9 |
| 16 | `tests/unit/` | Broncodetests: typografieklassen bestaan, geen `outline-none` zonder vervanging, sleutelpariteit (P3-7) |
| 17 | `tests/e2e/` + config | Alleen bij Q3 = ja: trechter en axe op 6 pagina's |
| 18 | `docs/SCHERMEN.md`, `docs/DECISIONS.md` | Antwoorden Q1/Q2/Q9/Q10 verwerken |

## Componenten en routes

```mermaid
graph TD
  layout[src/app/lang/layout.tsx] --> header[layout/Header.tsx]
  layout --> gerr[app/global-error.tsx]
  home[lang/page.tsx] --> card[catalog/ProductCard.tsx]
  cat[lang/category/page.tsx] --> listing[catalog/Listing.tsx] --> card
  search[lang/zoeken/page.tsx] --> listing
  product[lang/product/slug/page.tsx] --> add[AddToCart.tsx] --> qty[QuantityStepper.tsx]
  cart[lang/winkelwagen] --> cartview[CartView.tsx] --> code[CodeField.tsx]
  checkout[lang/afrekenen] --> cv[CheckoutView.tsx] --> fields[CustomerFields.tsx]
  order[lang/bestelling/token] --> oa[OrderActions.tsx]
  review[lang/beoordelen/token] --> rf[ReviewForm.tsx]
```

## Risico's en rollback

- Kop/layout raakt elke pagina: stap 5 apart te testen op alle routes, NL en EN.
- Kopniveau kaart: verandert de documentstructuur (ook SEO; WZ-2 toetst).
- 14 px-labels kunnen filters en footer breder maken: controleren op 360 px.
- Rollback: alles is UI, geen migratie of datacontract; terugdraaien met `git revert`.

## Testaanpak

- **Unit:** broncodetests (stap 16); bestaande `theme.test.ts` en `i18n.test.ts` groen.
- **E2E/axe:** alleen bij Q3 = ja.
- **Handmatig (Tester, lokaal):** toetsenbordronde (spec § 11.2), 360 px en 1280 px,
  320 px/200 % zoom, licht en donker, NL en EN. Schermlezer (NVDA) op afrekenen en
  beoordelen — kan Claude niet zelf; wordt in het testrapport als niet uitgevoerd
  gemeld of door de gebruiker gedaan.

## Status gates

- [x] GATE 1 plan (GO gebruiker, 2026-12-12)
- [x] GATE 2 testresultaat (GO gebruiker, 2026-12-12)
- [x] GATE 3 commit en push (GO gebruiker, 2026-12-12, d42b5cb)
- [ ] GATE 4 uitrol (gebruiker) en live gecontroleerd
