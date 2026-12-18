# WZ-3 — UX-audit van de winkel (live wonzo.nl en repo)

- **Datum:** 2026-12-14
- **Branch bij het lezen:** `feature/wz-2-seo-aeo-geo` (schoon, commit `4357748`)
- **Soort:** audit, geen bouw. Er is geen applicatiecode gewijzigd.
- **Bronnen:** WZ-1 en WZ-2 (`report-out`, `ux-spec`), `docs/BRAND.md`, `docs/SCHERMEN.md`, `docs/ACCESSIBILITY.md`, `.claude/rules/frontend.md`, D-33, D-35, D-38, D-40, de componenten in `src/components/`, de tokens in `src/app/globals.css`.

Claimlabels: **GEMETEN 2026-12-14** = zelf gemeten in deze audit; **BEREKEND** = contrast uit de tokenwaarden in `globals.css`; **AANNAME** = uit de code gelezen of afgeleid, niet in een browser gezien.

---

## 1. Wat ik gedaan heb, en de grens daarvan

**Gedaan (GEMETEN 2026-12-14).** Headless Chromium (de Playwright die al in de repo staat) tegen de live site, ongeveer 40 paginaladingen in totaal, geen vragen naar andere hosts. Per pagina titel, kopstructuur, canonical, robots, JSON-LD, horizontale overloop, klikdoelen, lettergrootte, axe (WCAG 2.0 t/m 2.2 A/AA) en schermafbeeldingen.
- 375 px licht: start, categorie, subcategorie, categorie pagina 2, product, zoeken (met en zonder resultaat), winkelwagen (leeg en met artikel), afrekenen (met artikel), retour, koopgids, "Zo werkt WonZo", 404, `/en`.
- 375 px donker: start, subcategorie, product, winkelwagen, afrekenen, koopgids.
- 1280 px licht: dezelfde set. 1280 px donker: start en product.
- Toetsenbord: negen Tab-stappen op de startpagina, en de focusstijl per stap.
- Toevoegen aan winkelwagen op een echt product, daarna winkelwagen en afrekenen (zonder iets te versturen).
- Breedtes 375, 360 en 320 px met een artikel in de winkelwagen.

**De repo is niet in een browser gerenderd.** Er draait geen lokale server, en een dev-server start de `.env` en dus de database. Alles wat ik over de repo zeg, komt uit de code en uit de tokens, en is AANNAME tenzij anders vermeld.

**Niet gezien:** de statuspagina van een bestelling (vraagt een echt token), een afgeronde betaling, het retourformulier ná opzoeken, de beheerkant, schermlezers, 200 % zoom, LCP en CLS, een lege categorie, een serverfout op afrekenen, de Engelse pagina's behalve de structuur van `/en`.

## 2. Belangrijkste conclusie: de live site loopt achter op de repo

De live site toont de staat van vóór WZ-1 en WZ-2. Bewijs, GEMETEN 2026-12-14:

| Waarneming live | Betekenis |
|---|---|
| Labels en merknamen op 13 px; "Klantenservice" in de voettekst 13 px | WZ-1 P1-3 (14 px) niet uitgerold |
| `/afrekenen` heeft de volledige kop met zoekveld en categorieën | WZ-1 P1-4 (slanke kop) niet uitgerold |
| Infobalk op mobiel in twee regels | WZ-1 P2-8 niet uitgerold (zie ook UX-04: ook in de repo waarschijnlijk nog twee regels) |
| `/wonen?pagina=2` geeft dezelfde pagina als `/wonen`: 224 kaarten, 46.073 px hoog op 375 px, canonical `/wonen` | WZ-2 S-04 (D-40) niet uitgerold |
| 404 heeft de titel van de startpagina ("WonZo — Slim spul voor thuis") | WZ-2 S-01 niet uitgerold |
| `llms.txt` noemt alleen de 5 hoofdcategorieën | WZ-2 S-07 niet uitgerold |

**De catalogus staat niet meer op mockdata.** De sitemap heeft echte producten en `/wonen` toont 224 artikelen met echte merken en foto's. Of de prijzen kloppen (D-03) heb ik niet gecontroleerd. Mijn oordeel over de inhoud (UX-12) rust op de echte catalogus.

**Gevolg:** een deel van wat je live ziet, is al opgelost in de repo. Dat staat per bevinding als "Repo" erbij. Eerst uitrollen en dan opnieuw meten is de goedkoopste stap (zie § 6, S-1).

## 3. Wat WZ-1 en WZ-2 al oplosten (niet opnieuw doen)

Gelezen in `WZ-1_report-out.md` en `WZ-2_report-out.md`, en waar kan bevestigd in de code:
- Focusring om de hele productkaart; kopniveaus op categorie en zoeken (h2 "Alle producten in …", kaarten h3).
- Labels 14 px; slanke kop op afrekenen; foutsamenvatting en veldfouten; 30-minutenzin bij de betaalknop; aantalkiezer met uitleg; `global-error.tsx`.
- Paginering per 48 als gewone links met `aria-current` en doelen van minstens 44 px (`Pagination.tsx`); `noindex` op zoeken, winkelwagen en afrekenen; eigen metabeschrijvingen; Organization-markup; vraagkoppen.
- Het filterformulier heeft eigen labels. Mijn eerste meting van "20×20 px"-selectievakjes is een **vals alarm**: de `label` eromheen is `min-h-11` en daarmee 44 px hoog (code, `Listing.tsx`).

## 4. Wat goed is (behouden)

- Eén `h1`, één `main`, skip-link als eerste Tab-stop, daarna logo, zoekveld, thema, taal, winkelwagen, categorieën: logische volgorde (GEMETEN 2026-12-14, live, licht).
- Focusstijl 2 px, token `--focus`. BEREKEND: 11,31:1 licht en 14,84:1 donker.
- axe: 0 overtredingen op start, categorie, subcategorie, product, winkelwagen, afrekenen en koopgids, licht én donker op 375 px (GEMETEN 2026-12-14). Axe kan gradiënten niet beoordelen; op de startpagina in het donker meldde het 13 nodes als "onbepaald" (kleurcontrast, vermoedelijk de hero). BEREKEND voor de uiteinden: gedempte tekst op `--brand-soft` donker ongeveer 5,3:1. De tussenwaarden zijn AANNAME.
- Contrast van de tokens (BEREKEND): gedempte tekst 5,48:1 (licht, op achtergrond) en 6,75:1 (donker, op vlak); "op voorraad" 5,00:1 en 7,38:1; rand `--border` 3,50:1 en 4,09:1; witte tekst op de oranje knop 4,90:1; knop donker 6,11:1; foutkleur 7,67:1 en 7,11:1. Alles haalt AA.
- Heldere productpagina: prijs "inclusief btw", voorraad, levertijd als bereik, verzendkosten met drempel, bedenktijd en retour in het koopblok.
- Lege staten zijn uitnodigingen: lege winkelwagen ("Naar de winkel"), zoeken zonder resultaat (tekst plus vijf categorietegels).
- Winkelwagenoverzicht: subtotaal, verzending, totaal, "Nog € 35,10 tot gratis verzending", "Prijzen inclusief btw", 30-minutenuitleg. Geen nep-urgentie, geen pop-ups, geen carrousel (D-35).
- Koopgids: tabellen hebben `caption`, `scope` op de kopcellen en een focusbaar scrollgebied met naam (`GuidePage.tsx`).
- Donker thema: product-foto's blijven op wit, tekstcontrast hoog, geen kleurlekken.

## 5. Bevindingen

Ernst: **hoog** (blokkeert een taak of een AA-criterium), **middel** (merkbaar voor conversie of gebruik), **laag** (polijsten). "Impact" noemt conversie (C) en SEO/AEO/GEO (S).

### UX-01 — Hoog — Kop is 404 px breed zodra er iets in de winkelwagen zit (alle pagina's)

- **Gezien (GEMETEN 2026-12-14, live):** met één artikel in de winkelwagen is `scrollWidth` 404 px op 375, 360 én 320 px. De rij met thema, taal en "Winkelwagen 1" steekt 29 px buiten beeld; de teller staat half buiten het scherm (`cart375.png`). Elke pagina scrolt zijwaarts, ook winkelwagen en afrekenen.
- **WCAG:** 1.4.10 Reflow (AA).
- **Repo (AANNAME):** `Header.tsx`, `CartLink.tsx` en `ThemeToggle.tsx` zijn voor het merendeel dezelfde markup. WZ-1 verkleint alleen onder 360 px het woord "Donker". Op 375 px blijft de rij dus waarschijnlijk te breed, en op 320 px blijft hij te breed door de teller. De e2e-reflowtest (`tests/e2e/shop.spec.ts`, 320 px) draait met een **lege** winkelwagen en vangt dit niet. Het "gemeten" 320 px-herstel in het WZ-1-rapport geldt dus alleen voor een lege wagen.
- **Voorstel:** onder `sm` de woorden "Donker", "English" en "Winkelwagen" alleen als `sr-only` (de knop houdt zijn naam), met het icoon zichtbaar en de teller als badge op het winkelwagenicoon. De rij past dan met marge op 320 px. Doelen blijven 44 px. Op `sm` en breder blijft alles zoals nu. Voeg een e2e-test toe die eerst een artikel in de winkelwagen zet en dan 320 en 375 px meet.
- **Impact:** C: de koper met artikel in de wagen, precies degene die wil afrekenen, krijgt een scheve pagina. S: geen.

### UX-02 — Hoog (proces) — Live loopt achter; wat WZ-1 en WZ-2 beloven is nog niet te zien

- **Gezien:** zie § 2.
- **Voorstel:** WZ-1 en WZ-2 uitrollen (GATE 3 en 4 uit de rapporten), daarna de lijst in § 2 en § 7 van `WZ-2_report-out.md` nalopen. Los daarvan: controleren of Googlebot en bingbot nog 403 krijgen (D-39, eigenaarsactie).
- **Impact:** C en S: `/wonen` is nu 1,3 MB HTML en een scrollpagina van 46.000 px op een telefoon (GEMETEN 2026-12-14, mobiel). Een 404 met de titel van de startpagina is een soft-404-risico.

### UX-03 — Middel — Productpagina mobiel: de koopknop staat twee schermen onder de vouw

- **Gezien (GEMETEN 2026-12-14, live, 375×800):** de knop "In winkelwagen" begint op y = 1558 px. De prijs staat op ongeveer y = 1250 px. Daarvoor komen kop (290 px), kruimelpad, een vierkante foto van 343 px, zes miniaturen in twee rijen (±150 px), merk, titel en een inleiding van vijf regels.
- **WCAG:** geen overtreding. Het raakt SCHERMEN ("eerst het doel van de pagina").
- **Voorstel (binnen huisstijl en D-35, geen vaste balk, WZ-1 Q8):**
  1. Miniaturen op mobiel in één rij met horizontale scroll en `scroll-snap` in plaats van twee rijen (zelfde knoppen van 64 px).
  2. De prijs en "op voorraad" direct onder de titel laten beginnen: het koopblok verhuist op mobiel naar voren, de inleiding eronder.
  3. Verplaats in de **DOM**, niet alleen met `order-`, zodat de leesvolgorde klopt (2.4.3, 1.3.2). De inleiding blijft in de eerste HTML, dus S blijft gelijk.
- **Impact:** C: de prijs en de knop in het eerste scherm en een half. S: neutraal; de tekst staat nog in de HTML, onder de h1.

### UX-04 — Middel — Kop neemt op mobiel 36 % van het scherm

- **Gezien (GEMETEN 2026-12-14, live, 375×800):** infobalk (2 regels), logo-rij, rij met thema/taal/winkelwagen, zoekveld en categoriebalk: ongeveer 290 px voordat de pagina begint. De categoriebalk scrolt horizontaal en snijdt "Dieren" af ("Di").
- **Repo (AANNAME):** `Header.tsx` zegt "two on a phone, so the bar stays one line", maar twee zinnen van ±220 en ±150 px passen niet naast elkaar op 343 px, dus ook daar breekt de balk waarschijnlijk. WZ-1 P2-8 is niet gemeten.
- **Voorstel:** logo en de drie acties in één rij (volgt uit UX-01), zoekveld eronder, categoriebalk met een zichtbaar afgesneden item als hint (nu valt "Dieren" er half af; dat is goed) en op mobiel één USP in de infobalk ("14 dagen bedenktijd") of de twee in één regel in kleinere zin. Welke USP blijft, kiest de eigenaar (vraag O-3). Streef naar ongeveer 200 px.
- **Impact:** C: meer inhoud boven de vouw op alle pagina's.

### UX-05 — Middel — Koopgids: prijs en afmetingen vallen op mobiel buiten beeld, zonder aanwijzing

- **Gezien (GEMETEN 2026-12-14, live, 375 px):** de tabel is `min-w-xl` (576 px) in een scrollgebied van 343 px. Je ziet alleen "Product" en een afgebroken "Afmeting…". De prijs en levertijd, juist wat je wilt vergelijken, staan achter horizontaal scrollen. Er is geen schaduw of tekst die dat zegt (`guide-mid.png`). Het gebied is wel focusbaar en heeft een naam (goed, 2.1.1).
- **WCAG:** 1.4.10 is hier niet geschonden (een tabel is een toegestane uitzondering), maar het is een bruikbaarheidsprobleem.
- **Voorstel:** de eerste kolom plakkerig (`sticky start-0`) met achtergrond, een rand- of schaduwhint aan de rechterkant en een korte regel boven de tabel: "Schuif opzij voor afmetingen, prijs en levertijd." Of: prijs onder de productnaam op mobiel in dezelfde cel. Houd het een echte `table` (AEO, citeerbaar). Geen kaartweergave die de tabelsemantiek vervangt.
- **Impact:** C en AEO: de gids is de pagina die D-38 als vergelijking bedoelt; de vergelijking is nu op een telefoon niet te zien.

### UX-06 — Middel — Sorteren zit achter "Filters" en vraagt een extra klik op "Toepassen"

- **Gezien (code `Listing.tsx`, bevestigd in het beeld):** op mobiel is er één dichtgeklapt blok "Filters". Sorteren zit daarin, naast merk en prijs, met één knop "Toepassen". Wie alleen goedkoopste eerst wil, doet vier handelingen.
- **Voorstel:** een eigen "Sorteren"-select met een kleine knop ernaast, buiten het filterblok, op mobiel en desktop. Niet automatisch versturen bij een wijziging (3.2.2 Change on input zonder waarschuwing). Zonder JavaScript blijft het een formulier. In het filterblok toont de samenvatting het aantal actieve filters ("Filters (2)").
- **Impact:** C: sorteren op prijs is de meest gebruikte handeling in een lijst (SCHERMEN). S: de varianten zijn al `noindex,follow` (D-40).

### UX-07 — Middel — Merkfilter is een lange lijst zonder inkorting

- **Gezien (GEMETEN 2026-12-14, live):** op `/wonen` staan 36 merken als losse selectievakjes, op een telefoon een scrollmuur. Namen zoals "Dem" en "BRA" zeggen de klant niets; sommige merken passen niet bij "slim spul voor thuis" (Peppa Pig).
- **Voorstel:** de eerste 8 merken op aantal, de rest achter een `details` "Toon alle merken (28)". Gekozen merken blijven altijd zichtbaar bovenaan. Het assortiment zelf is een keuze van de eigenaar (D-02), geen UX-besluit.
- **Impact:** C. S: geen.

### UX-08 — Middel — Donker thema: gekozen staat en gevulde knoppen hebben ±1,6 tot 1,8:1 tegen de pagina

- **Gezien (GEMETEN 2026-12-14, `sub-filters-dark.png`):** de gekozen categoriepil "Opslag en organisatie" is een petrol vlak (`#0e4d4a`) op de donkere achtergrond. BEREKEND: 1,81:1 tegen `#1d1a17`, 1,60:1 tegen het vlak `#28241f`. Hetzelfde geldt voor de huidige pagina in `Pagination.tsx` (`bg-petrol … ring-petrol`) en het petrol zoek- en "Toepassen"-vlak. De witte tekst in het vlak is wel goed leesbaar (9,64:1), dus de knoppen zijn bruikbaar. Het gaat om de **gekozen staat**, die alleen door de vulling verschilt van de ongekozen pil.
- **WCAG:** 1.4.11 Non-text contrast (3:1) voor de indicator van een staat; 1.4.1 (staat alleen door kleur).
- **Voorstel:** in het donker een lichte rand van 2 px in `--foreground` op de gekozen pil, het huidige paginanummer en de gekozen sorteerkeuze, of een vinkje-icoon voor de tekst op de gekozen pil. Alleen `globals.css` en één variant in `ui.tsx` of de pil; geen nieuwe kleur (D-33 blijft OPEN; dit is een kleine correctie, geen nieuwe kleurkeuze). Voeg de regel toe aan `tests/unit/theme.test.ts`.
- **Impact:** toegankelijkheid; geen effect op S.

### UX-09 — Middel — Vertrouwen: geen betaalmethodes in beeld voor de laatste stap

- **Gezien:** op mobiel verbergt de kop de derde belofte ("Betalen met iDEAL", `hidden sm:inline-flex`). Op productpagina en winkelwagen staat geen betaalmethode. Pas op afrekenen staat de tekst "Daarna betaal je bij Mollie met iDEAL, Apple Pay, Google Pay of creditcard". punt 3 van § Vertrouwen in `docs/SCHERMEN.md` vraagt "de logo's erbij". Er zijn geen logo's in `public/brand`.
- **Voorstel:** een rij betaalmethodes onder de knop "Afrekenen" in de winkelwagen en in de voettekst. Eerst als **tekst met icoon** ("iDEAL · Apple Pay · Google Pay · creditcard"), logo's alleen na toestemming van de eigenaar (merkregels van de uitgevers, bestandsbeheer, alt-tekst). Toon dezelfde belofte ook op mobiel in de voettekst. Vermeld het in de koopgids niet.
- **Impact:** C: iDEAL is het sterkste vertrouwenssignaal in NL (D-05, `docs/ONDERZOEK.md`). S/AEO: een zin "Betalen kan met iDEAL, Apple Pay, Google Pay en creditcard" is te citeren; zet hem ook in `/zo-werkt-wonzo` als hij er niet staat (niet nagelezen).

### UX-10 — Middel — Productnamen en inleidingen uit de leverancierscatalogus lezen niet als winkel

- **Gezien (GEMETEN 2026-12-14, sitemap live):** `koffer-63789`, `koffer-63790`, `koffer-63791` (drie producten met dezelfde naam; het was eerder een papieren opbergzak, D-07), `boeketten-gift-decor-140721/140722`, `ophangdecoratie-vis-143354`, `raad-van-bestuur-pincello-big-s3602308-huis-pijlen-13-5-x-25-141928` (een nietszeggende, lange naam), en merkkoppen in de naam naast het merk dat al boven de titel staat ("Kledingvouwer InnovaGoods").
- **Voorstel:** dit is geen code, het is redactie. D-07 heeft het scherm al (`/beheer/productteksten`, naam en inleiding per taal). Voorstel: de top 30 meest bekeken of op voorraad diepste producten eerst; kaarten op de startpagina en in de koopgids als eerste. Een klein hulpmiddel in het paneel ("producten zonder eigen naam of inleiding, op voorraad gesorteerd") hoort in een volgende story.
- **Impact:** C en S/AEO: productnaam is de h1, de titel en de eerste regel in een citaat. Dat 91 % geen eigen inleiding had, staat al in WZ-2 § 6.

### UX-11 — Laag — Startpagina heeft twee zoekvelden met dezelfde naam

- **Gezien (GEMETEN 2026-12-14, `home-m-light.png`, `home-d-light.png`):** zowel de kop als de hero heeft `form role="search"` met dezelfde label "Waar ben je naar op zoek?" De twee staan op 375 px binnen 450 px van elkaar. Screenreaders melden twee even benoemde zoek-landmarks.
- **WCAG:** 1.3.1 best practice (unieke landmarknaam); geen AA-fout.
- **Voorstel:** op de startpagina geeft de hero zijn eigen naam ("Zoek in de winkel"), of het zoekveld in de kop verdwijnt op de startpagina onder `md` (de hero doet dan het werk, zoals `Hero.tsx` bedoelt). Keuze: vraag O-4.
- **Impact:** C: minder herhaling bovenaan. S: geen.

### UX-12 — Laag — Winkelwagenregel: de productnaam lijkt geen link

- **Gezien (GEMETEN 2026-12-14, `cart375.png`, live):** de naam is vet zwart zonder onderstreping; de foto is ongeveer 48 px.
- **Repo (code, `CartView.tsx`):** de naam is wel een `Link`, met onderstreping alleen bij hover (`hover:underline`); de foto is `w-20` (80 px) en bewust uit de tabvolgorde gehaald. De foto-maat is dus al opgelost; de live site is ouder.
- **WCAG:** 1.4.1 (een link die alleen bij hover als link te herkennen is, op een touchscreen nooit). Geen harde overtreding, want de naam staat niet in lopende tekst, maar het is een gemiste aanwijzing.
- **Voorstel:** onderstreping in rust (`underline decoration-1 underline-offset-4`), zoals de links elders in de winkel. Doel minstens 44 px hoog (regelhoogte plus `py`).
- **Impact:** C: terugkeren naar een artikel vóór het afrekenen. S: geen (de pagina is `noindex`).

### UX-13 — Laag — Productnaam op de kaart wordt na 3 regels afgekapt met "…"

- **Gezien (GEMETEN 2026-12-14, `sub-cards.png`):** "Kledingorganizer Plusrobe voor 40 kledingstukken …", "Droogrek op wielen Dolver met …". Het kenmerk dat het artikel onderscheidt, valt weg.
- **Voorstel:** `line-clamp-3` houden (rastergelijkheid), maar de eerste regel van de naam voor merk en type laten staan, en de brand al boven de naam: redactioneel (UX-10). De volledige naam staat in de HTML (geen S-verlies). Lage prioriteit.

### UX-14 — Laag — Prijsfilter: ongeldige invoer wordt stil genegeerd

- **Gezien (code, AANNAME):** `Listing.tsx` en `parseListingQuery` negeren een niet-numerieke waarde; er is geen melding, geen "€" en geen uitleg van het formaat.
- **Voorstel:** een vaste hint onder de velden ("Hele euro's, bijvoorbeeld 25") en een melding op de resultaatpagina als een waarde genegeerd is (`aria-describedby`). WCAG 3.3.1/3.3.3 geldt voor de fout, niet voor het negeren. Laag.

### UX-15 — Laag — 404: titel van de startpagina en dubbele `<title>` (restpunt WZ-2)

- **Gezien (GEMETEN 2026-12-14, live):** status 404, `noindex`, maar titel "WonZo — Slim spul voor thuis". WZ-2 repareert de titel; het restpunt "twee `<title>` na hydratatie" staat daar open (`WZ-2_report-out.md` § 5).
- **Voorstel:** na de uitrol controleren; de dubbele tags opruimen als de lead dat besluit. Geen nieuwe actie in dit document.

### UX-16 — Laag — Foto's op de startpagina en de categorietegels

- **Gezien (GEMETEN 2026-12-14):** de categorietegels gebruiken één product (een kruidenrek voor "Wonen", een parasol voor "Tuin"). Dat zegt weinig over de categorie.
- **Voorstel:** een tegel met een eigen beeld of een samengesteld beeld van twee of drie producten; of de tegels met alleen naam en een korte zin ("Opslag, meubels, decoratie"). Keuze van de eigenaar (O-6), want het is merkbeeld.

### UX-17 — Laag — Klikdoelen

- **Gezien (GEMETEN 2026-12-14):** op de koopgids zijn de productlinks in de tabel 18 px hoog (WCAG 2.5.8 vraagt 24 px, tenzij er ruimte rond het doel is: de rijen hebben ±65 px tussenruimte, dus het criterium wordt gehaald via de spatiëring). De link "Nixlo" in de voettekst is 31×18 px, maar staat in een zin ("Website door Nixlo") en valt onder de uitzondering voor inline links. Geen overtreding.
- **Voorstel:** alleen opletten bij een nieuw ontwerp van de tabel (UX-05): houd de regelhoogte van de link op 24 px of meer.

## 6. Geprioriteerd

### Quick wins (klein, geen nieuwe keuzes)

| # | Wat | Waarom | Bevinding |
|---|---|---|---|
| S-1 | WZ-1 en WZ-2 uitrollen en § 2 opnieuw meten | Het meeste van wat live opvalt, is al opgelost | UX-02 |
| S-2 | Kopactie-rij onder `sm` icoon-only met teller als badge; e2e met een artikel in de wagen op 320 en 375 px | Zijwaarts scrollen bij elke koper met een artikel | UX-01 |
| S-3 | Gekozen staat in het donker: rand of vinkje | 1.4.11 | UX-08 |
| S-4 | Miniaturen in één rij op mobiel | Minder scrollen vóór de knop | UX-03 |
| S-5 | Sorteren buiten het filterblok, met eigen knop | Meest gebruikte filterhandeling | UX-06 |
| S-6 | Hint en sticky eerste kolom in de koopgids-tabel | Prijs zichtbaar maken | UX-05 |
| S-7 | Betaalmethodes als tekst onder "Afrekenen" en in de voettekst | Vertrouwen | UX-09 |
| S-8 | Merkfilter inkorten tot 8 | Scrollmuur | UX-07 |
| S-9 | Winkelwagenregel: onderstreping van de productnaam in rust | Herkenbaar als link | UX-12 |

### Grotere stappen

| # | Wat | Opmerking |
|---|---|---|
| G-1 | Koopblok vooraan op mobiel, inleiding eronder (DOM-volgorde) | Raakt productpagina; vraagt een test op S (tekst blijft in de eerste HTML) en op WZ-1-tests |
| G-2 | Mobiele kop herontwerpen tot ongeveer 200 px | Samen met S-2 en vraag O-3 |
| G-3 | Redactie van productnamen en -inleidingen, met een lijst in het paneel | Grootste invloed op conversie en AEO; eigenaar of een volgende story |
| G-4 | Betaallogo's met toestemming en merkregels | Alleen na besluit eigenaar (O-2) |
| G-5 | Meer koopgidsen (D-38, open) | Waarde alleen als de eerste goed gelezen wordt (UX-05) |
| G-6 | Meetronde: schermlezer, 200 % zoom, LCP/CLS op de echte catalogus | Staat in WZ-1 § 5 en WZ-2 § 5 nog open |

## 7. Acceptatiecriteria (voor Engineer en Tester, wanneer deze punten gebouwd worden)

1. Met een artikel in de winkelwagen is `document.documentElement.scrollWidth <= viewport` op 320, 360 en 375 px, op start, categorie, product, winkelwagen en afrekenen (nieuwe e2e-test, `localStorage` voorgevuld). De knoppen thema, taal en winkelwagen hebben een toegankelijke naam en een doel van minstens 44×44 px.
2. Op 375 px staat de prijs binnen het eerste scherm na de titel, en de koopknop begint binnen 1.100 px van de paginatop (te meten met e2e, AANNAME-drempel te bevestigen door de lead).
3. Het sorteren werkt zonder JavaScript en zonder het filterblok te openen; de gekozen sortering is zichtbaar.
4. In het donkere thema heeft de gekozen pil, de huidige pagina en de gekozen sortering een niet-kleur-indicator (rand of vinkje) van minstens 3:1 tegen de achtergrond. Regel in `tests/unit/theme.test.ts`.
5. De koopgidstabel toont op 375 px de productnaam en de prijs zonder zijwaarts te scrollen, of zegt in een zichtbare regel dat er zijwaarts gescrold kan worden; de eerste kolom blijft zichtbaar tijdens het scrollen.
6. Merkfilter toont maximaal 8 merken en een `details` voor de rest; gekozen merken blijven zichtbaar.
7. De productnaam in de winkelwagenregel is in rust als link herkenbaar (onderstreping) en heeft een doel van minstens 44 px.
8. axe A/AA blijft 0 overtredingen in licht en donker, op 375 en 1280 px, op de pagina's uit § 1. Elke gewijzigde pagina krijgt dezelfde `h1`-, canonical-, robots- en JSON-LD-uitkomst als vóór de wijziging (vergelijk met `WZ-2_testrapport.md`).
9. NL en EN hebben dezelfde nieuwe sleutels; check-messages blijft groen. Ontwerp voor de langste tekst: Engels is in de kop ("Contact and company details", "Storage and organising") meestal langer.

## 8. Toegankelijkheid: status per punt

| Punt | Status | Basis |
|---|---|---|
| Contrast licht en donker (tekst, UI) | Voldoet, met één uitzondering: gekozen staat in het donker (UX-08) | BEREKEND uit tokens, axe 0 overtredingen |
| Toetsenbord, volgorde, focus zichtbaar | Voldoet op de startpagina (live, licht) | GEMETEN 2026-12-14, 9 stappen |
| Focus in donker | Aangenomen goed (14,84:1) | AANNAME, niet in beeld gezien |
| Skip-link, landmarks, kopstructuur | Voldoet; twee zoek-landmarks met dezelfde naam op start (UX-11) | GEMETEN 2026-12-14 |
| Formulieren: labels, autocomplete | Voldoet op afrekenen (e-mail, tel, naam, postcode, straat, plaats hebben een label en `autocomplete`; huisnummer `off`) | GEMETEN 2026-12-14 live |
| Foutmeldingen en foutsamenvatting | Gebouwd in WZ-1, niet live gezien | AANNAME |
| Reflow 320 px | **Faalt met een artikel in de wagen** (UX-01); leeg voldoet | GEMETEN 2026-12-14 live |
| Doelgrootte 2.5.8 | Voldoet; zie UX-17 | GEMETEN 2026-12-14 |
| `prefers-reduced-motion` | Niet getest | Niet geverifieerd |
| Zoom 200 % | Niet getest | Niet geverifieerd |
| Schermlezer (NVDA, VoiceOver) | Niet getest | Niet geverifieerd |
| `lang` op `<html>` | `nl` op de Nederlandse, `en` op de Engelse startpagina | GEMETEN 2026-12-14 |
| Alt-teksten | Geen `img` zonder `alt` op de gemeten pagina's | GEMETEN 2026-12-14 |

## 9. SEO, AEO en GEO: wat mijn voorstellen raken

- **Geen voorstel verwijdert tekst uit de eerste HTML.** UX-03 verplaatst de inleiding in de DOM, maar houdt hem onder de h1 en vóór de beschrijving; test na afloop `curl`-vergelijking van de tekst vóór en na.
- **Kopstructuur:** niet wijzigen; alle voorstellen laten h1 en h2 zoals ze zijn. Live (GEMETEN 2026-12-14) hebben categorie en subcategorie 1 h1, 4 h2, 224 of 32 h3; na WZ-2 zijn dat er weinig h2 en kaarten als h3.
- **Interne links:** UX-12 verandert alleen de weergave van een bestaande link; neutraal. UX-07 en UX-06 houden filter- en sorteervarianten `noindex,follow` (D-40).
- **AEO/GEO:** een betaalmethodezin (UX-09) en een scrollhint (UX-05) zijn te citeren tekst. Productnamen en -inleidingen (UX-10) zijn de grootste winst voor citeerbaarheid. De koopgids staat goed: `caption`, tabel, drie `ItemList`'s, datum "Bijgewerkt op".
- **Markering:** de live product- en categoriepagina's hebben `Product`/`BreadcrumbList`/`OnlineStore`; de startpagina `WebSite` en `OnlineStore`. Rich Results Test is niet gedraaid (zie WZ-2 § 5).

## 10. Open vragen voor de eigenaar

| Id | Vraag | Voorstel |
|---|---|---|
| O-1 | Mag WZ-1 en WZ-2 nu live (GATE 3 en 4)? | Ja, en daarna dit document opnieuw langs. |
| O-2 | Betaallogo's (iDEAL, Apple Pay, Google Pay, creditcard) tonen? Dat vraagt de merkregels van elke partij. | Eerst tekst met icoon; logo's alleen na jouw besluit. |
| O-3 | Welke belofte blijft op mobiel in de infobalk: bedenktijd, levertijd of iDEAL? | "14 dagen bedenktijd" en "Betalen met iDEAL" bij de drie op desktop. |
| O-4 | Startpagina: blijft het grote zoekveld, en verdwijnt dan het zoekveld in de kop op mobiel? | Ja; hero doet het werk (zoals `Hero.tsx` bedoelt). |
| O-5 | Wie schrijft de eigen namen en inleidingen voor de top 30 producten, en wanneer? | Jij of een volgende story met een lijst "zonder eigen tekst". |
| O-6 | Categorietegels: beeld van één product, samengesteld, of alleen tekst? | Samengesteld of tekst; eenvoudig te wijzigen. |
| O-7 | Donker thema (D-33): de kleuren zijn nog niet goedgekeurd. Mijn correctie UX-08 gebruikt geen nieuwe kleur; akkoord? | Ja, en D-33 daarna beslissen. |
| O-8 | Wie houdt "Bijgewerkt op" op `/zo-werkt-wonzo` bij? (open uit WZ-2 O-8) | Dezelfde persoon die de bedrijfsfeiten wijzigt. |

## 11. Wat ik niet heb kunnen verifiëren

- De repo-wijzigingen van WZ-1 en WZ-2 in een browser (geen lokale server; zie § 1). Alle "Repo"-uitspraken zijn AANNAME uit de code.
- Statuspagina van een bestelling, de betaalstap bij Mollie, het retourformulier na opzoeken, het donkere thema op afrekenen na een fout.
- Schermlezers, 200 % zoom, `prefers-reduced-motion`, LCP en CLS, de Engelse pagina's op inhoud en lengte.
- Of de prijzen op de live catalogus kloppen (D-03). Ik heb ze niet vergeleken met de leverancier.
- De kleur van tekst op de gradiënt van de hero in het donker (axe kon dat niet beslissen; uiteinden BEREKEND, tussenwaarden AANNAME).
- De uitslag van Search Console en Bing Webmaster Tools.

## 12. Bestanden en tijdelijke metingen

- Schermafbeeldingen en meetgegevens: `C:\Users\Roksess99\AppData\Local\Temp\claude\s\918648045999\scratchpad\shots\` (o.a. `cart375.png`, `sub-filters-dark.png`, `guide-mid.png`, `res.json`). Tijdelijk en niet in de repo.
- Gelezen code: `src/components/layout/Header.tsx`, `CartLink.tsx`, `ThemeToggle.tsx`, `src/components/catalog/Listing.tsx`, `Pagination.tsx`, `GuidePage.tsx`, `ProductCard.tsx`, `ProductGallery.tsx`, `src/app/[lang]/product/[slug]/page.tsx`, `src/app/globals.css`, `tests/e2e/shop.spec.ts`.
