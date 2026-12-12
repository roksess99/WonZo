# WZ-1 testrapport

## Samenvatting
Baseline gemeten; geen code gewijzigd. Na-meting volgt in dit bestand.

## Omgeving en commit
Branch feature/wz-1-ux-toegankelijkheid, commit 6c7c0ba (ongecommitte docs-wijzigingen alleen). Dev-server localhost:3000 draaide al (mock-catalogus, niet door mij gestart). Datum 2026-12-12.

## Baseline (GEMETEN 2026-12-12)
| Check | Resultaat |
|---|---|
| pnpm lint | geen fouten |
| pnpm typecheck | geen fouten |
| pnpm test | 31 bestanden, 387 geslaagd, 0 gefaald |
| check-messages | PASS, 590 sleutels per taal |
| pnpm audit | "No known vulnerabilities found" (D-37 braces niet gemeld) |
| next build --webpack | NIET gedraaid in de baseline (opdracht: alleen noteren/geen build) |

## P1-toestand voor de wijziging (GEMETEN 2026-12-12)
- P1-1: `src/components/catalog/ProductCard.tsx:30` heeft `focus-visible:outline-none` op de Link zonder eigen vervangende ring. Hero.tsx:89 heeft wel een vervanging (after-ring). Enige andere outline-none: layout.tsx:77 (main, tabIndex -1, bewust).
- P1-2: `text-h3` komt 1x voor: `product/[slug]/page.tsx:152`; er is geen `--text-h3` in globals.css.
- P1-3: `--text-label: 13px` (globals.css:111), line-height 16px.
- P1-4: op /afrekenen staan `nav aria-label="Categorieën"` en een zoekveld (1 treffer type=search/role=search) plus kruimelpad; volledige kop.
- P1-5 kopvolgorde in HTML (dev-server, NL):
  - /: h1 h2 h2 h3 h2 ... h3 (h2-secties boven kaarten)
  - /tuin: h1 h2 h2 h2 h2 h3 x17 (er staan h2's vóór de kaarten; de spec-claim "h1 -> h3 zonder h2" is in deze HTML niet letterlijk waar; of die h2's direct vóór het raster staan en wat ze zijn, niet nader gemeten)
  - /zoeken?q=stoel: h1 h2 h2 h3 x22 (idem)
  - product (set-oven-en-barbecuemat...): h1 h2 h3 h2 h2 h2 h3 h2 h2
  - /afrekenen: h1 h2 h2
- P1-7: `QuantityStepper.tsx:54` `disabled={value <= 1}` en :75 `disabled={value >= upper}`; geen aria-disabled, geen uitleg.

## Na-meting (GEMETEN 2026-12-12)
| Check | Resultaat |
|---|---|
| lint / typecheck | geen fouten |
| pnpm test | 32 bestanden, 392 geslaagd, 0 gefaald (baseline 387) |
| check-messages | PASS, 598 sleutels per taal |
| pnpm test:e2e (next build --webpack naar .next-e2e + start :3100) | 21 geslaagd, 1 overgeslagen (toetsenbordtest alleen desktop), 0 gefaald; bouw OK; axe A/AA op home, categorie, zoeken, afrekenen, product, winkelwagen: 0 overtredingen |
| pnpm audit | geen kwetsbaarheden |
| validate-template | PASS |

Mutatietest (tijdelijk teruggedraaid, daarna byte-identiek hersteld, git diff-stat ongewijzigd): met `focus-visible:outline-none` op de kaartlink en `text-h3` op de productpagina faalt ui-guard 3x (tokencheck, outline-none-check, kaartring); 389/392. De tests toetsen dus echt.

Per item: P1-1 kaartring vervuld (e2e + Tab: ring op ::after bij alle kaarten). P1-2 vervuld (geen text-h3 meer; ui-guard). P1-3 label-token vervuld (guard >=14px). P1-4 vervuld (/afrekenen: 0 nav Categorieen, 0 zoekveld; e2e slim header NL+EN). P1-5 vervuld: kaarttitel is h2 onder h1 (categorie: H1 H2...; product H1 H2 H2 H2 H2 H3...); op home blijft H1 H2 H3 H3 H3 H2 (kaarten onder h2-sectie, logisch). P1-7 vervuld (e2e: knop op limiet focusbaar met uitleg). Toetsenbord home: Tab-volgorde logisch, elke focusbare stop heeft zichtbare ring (own of after). 
NIET VERVULD: 320px zonder horizontaal scrollen: home, categorie, zoeken, product, winkelwagen scrollWidth 372 > 320 (alleen /afrekenen ok). Oorzaak: de actierij in de kop (`div.ms-auto flex items-center gap-1 md:ms-0`, links min-h-11 px-3) loopt tot 372px. 
NIET UITGEVOERD: schermlezer (NVDA/VoiceOver), 200% zoom, LCP/CLS onder 4G (geen tooling/meting), toetsenbordronde voor winkelwagen en het volledige product-naar-winkelwagenpad (alleen home gelopen; funnel wel door e2e).
## Regressie / Conventiecheck / Restgevallen
Volgt bij de na-meting. Voorbehoud: geen browser, dus focusring en grootte ongemeten.

**Toelichting lead (`GEMETEN` 2026-12-12, curl op localhost:3000):** de h2's die
in de ruwe HTML vóór de kaarten staan, zijn `about-category`/`about-buying` (blokken
onder het raster) en `footer-service`/`footer-company`. Ze komen eerst in de HTML
omdat het productraster via Suspense later wordt nagestuurd. In het weergegeven DOM
volgt de kaart-h3 direct op de h1: de bevinding P1-5 uit de spec blijft staan.

## Herstel 320 px en hermeting (lead, `GEMETEN` 2026-12-12)

Keuze gebruiker (GATE 2, 2026-12-12): onder 360 px toont de themaknop alleen het
icoon; het woord blijft de naam voor schermlezers (`ThemeToggle.tsx`,
`max-[359px]:sr-only`). Het probleem bestond al vóór WZ-1 (kop ongewijzigd).
Nieuwe e2e-tests "reflow at 320px" op home, categorie, zoeken, product, winkelwagen
en afrekenen. Na het herstel: `pnpm lint` en `pnpm typecheck` schoon,
`pnpm test` 392 geslaagd, `pnpm test:e2e` 33 geslaagd en 1 bewust overgeslagen,
0 gefaald. Vóór het herstel mat de Tester `scrollWidth` 372 bij 320, dus de nieuwe
tests zouden toen falen.
