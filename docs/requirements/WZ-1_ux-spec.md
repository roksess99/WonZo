# WZ-1 — UX-audit en ontwerpspec van de winkel

Story: UI, UX en toegankelijkheid van de winkel verbeteren. Beheerpaneel buiten scope.
Datum: 2026-12-12. Auteur: UX/UI Designer. Status: voorstel, wacht op antwoorden in § 8.

Bronnen: `docs/BRAND.md`, `docs/SCHERMEN.md`, `docs/ACCESSIBILITY.md` (WCAG 2.2 AA, D-28),
`.claude/rules/frontend.md`, D-22, D-33, D-35, D-38. Geen applicatiecode gewijzigd.

Claimlabels: `GEMETEN` (door mij in code of op de lokale dev-server nagekeken),
AANNAME (niet gemeten, in een browser te bevestigen).

---

## 1. Doel en gebruiker

Klant: Nederlandse consument, meestal op een telefoon (360 px), die huis-, tuin-, sport- of
dierenspullen zoekt, twijfelt en zonder account wil afrekenen. Taak per scherm volgens het
trechterprincipe (`docs/SCHERMEN.md`). Uitkomst die telt: een klant komt zonder
verrassing van product naar betaling, met toetsenbord, schermlezer en zoom net zo goed als met
een duim.

```mermaid
flowchart LR
  A[Home / categorie / zoeken] --> B[Product]
  B -->|In winkelwagen| C[Winkelwagen]
  C -->|Afrekenen| D[Afrekenen: slanke kop]
  D -->|Bestellen en betalen| E[Mollie]
  E --> F[Statuspagina]
  D -. fout .-> D
  C -. niet leverbaar / beperkt .-> C
```

## 2. Hoe gelezen: wat klopt en wat niet van de Analyst-lijst

Bij nalezen wijken enkele punten af (GEMETEN 2026-12-12):

| Analyst-punt | Bevinding na controle |
|---|---|
| 1 ProductCard-focus | Bevestigd dat er geen vervangende ring is. Nuance: `globals.css:137` (`:focus-visible`) staat buiten Tailwinds lagen en wint van `focus-visible:outline-none` (zie de uitleg in `Hero.tsx:85`). Waarschijnlijk (AANNAME, browsercontrole nodig) krijgt dus alleen de naamtekst een ring, niet de hele kaart. De regel is dan overbodig en misleidend, het resultaat is een kleine ring op een kaart die als geheel klikbaar is. |
| 5 aria-invalid/describedby | Gedeeltelijk onjuist. `CheckoutView` en `OrderActions` renderen `CustomerFields`, en die zet `aria-invalid` en `aria-describedby` goed (`CustomerFields.tsx:103-111`). Echte gaten: `ReviewForm`, `CodeField`, en de samenvatting bij één serverfout (zie P1-6). |
| 7 ThemeToggle aria-pressed | Niet toevoegen. De knop wisselt van naam ("Donker thema" / "Licht thema"); een naam die de actie zegt plus `aria-pressed` is dubbel en verwarrend. De CSS-verbergmethode (`display:none`) houdt ook de verborgen tekst uit de toegankelijkheidsboom. Blijft: controleren met een schermlezer (P3-4). |
| 8 geen skeletten | Gedeeltelijk onjuist. `CategoryPage.tsx:87`, `GuidePage.tsx:157`, home en zoeken hebben `Suspense` met skelet. Echt ontbrekend: afrekenen (alleen tekst), en de productpagina. Een `loading.tsx` bij de productpagina is bewust géén voorstel: de pagina beslist uit data over 404 en 308 (`.claude/rules/frontend.md`), en een laadscherm erboven zou die als status 200 versturen. |
| 10 tijdslimiet | Nagelezen: de melding staat wel in de winkelwagen (`CartView.tsx:169`, `holdNote`) maar niet op afrekenen, waar de klant de knop indrukt (P2-3). |
| 11 koppen | Bevestigd en erger dan gedacht: zie P1-5. |

---

## 3. Prioriteit en samenvatting

P1 = WCAG-overtreding of regelbreuk, P2 = duidelijke UX-winst, P3 = nice-to-have.

| Id | Titel | WCAG |
|---|---|---|
| P1-1 | Kaartfocus onduidelijk (ring alleen om naam) | 2.4.7 |
| P1-2 | `text-h3` bestaat niet (kop "Tijdelijk uitverkocht" ongestyled) | regelbreuk BRAND |
| P1-3 | `text-label` 13 px tegen minimum 14 px (documentconflict) | regelbreuk |
| P1-4 | Afrekenen toont volledige kop met categorienavigatie | regelbreuk SCHERMEN |
| P1-5 | Koppen springen h1 naar h3 op categorie, zoeken | 1.3.1 |
| P1-6 | Fouten: ReviewForm, CodeField, samenvatting bij één serverfout | 3.3.1, 3.3.3, 4.1.3 |
| P1-7 | Stille `disabled` op aantalknoppen | regelbreuk frontend.md |
| P2-1 | Aantalkiezer: foutmelding niet voorgelezen | 4.1.3 |
| P2-2 | Focus raakt kwijt na wisselen van paneel (code, annuleren) | 2.4.3 |
| P2-3 | Hold-melding van 30 min ook op afrekenen | 2.2.1 (te beoordelen) |
| P2-4 | `aria-disabled`-knoppen voeren toch uit | regelbreuk |
| P2-5 | Lege staat categorie zonder weg verder | SCHERMEN |
| P2-6 | Afrekenen: laden als skelet, "alle velden verplicht", telefoontekst | 3.3.2 |
| P2-7 | Kooppunt: knop volle breedte, aantal eronder (SCHERMEN) | SCHERMEN |
| P2-8 | Kop mobiel compacter, huidige categorie aangeven | 2.4.8 (AAA, wel winst) |
| P2-9 | Mobiel: totaal en primaire actie in beeld op winkelwagen en afrekenen | UX |
| P2-10 | Zoekveld: placeholderkleur uit tokens | 1.4.3 (AANNAME) |
| P3-1 | Beoordelingssterren: verschil niet alleen met kleur | 1.4.1 |
| P3-2 | `error.tsx` bundelt beide talen; `global-error.tsx` ontbreekt | UX, perf |
| P3-3 | Foutsamenvatting-links verplaatsen echt de focus | 2.4.3 |
| P3-4 | ThemeToggle controleren met schermlezer | 4.1.2 |
| P3-5 | Kaart mist artikelnummer (SCHERMEN) | SCHERMEN |
| P3-6 | Annuleren: focus op "Nee, behouden" | UX |
| P3-7 | Test dat tokens en focus bewaakt (zonder nieuwe dependency) | proces |

---

## 4. Wireframes en ontwerp van de grotere wijzigingen

### 4.1 Afrekenen met slanke kop (P1-4)

Doel: elke link op afrekenen is een uitgang (`docs/SCHERMEN.md`). Wat blijft: logo (naar
home, de klant moet weg kunnen), taalkeuze, themaknop. Wat weg: infobalk, zoekveld,
categorienavigatie, winkelwagenlink (er is al "Terug naar je winkelwagen" en het kruimelpad).
De voettekst blijft volledig: bedrijfsgegevens, voorwaarden en privacy horen vóór betalen
bereikbaar te zijn (wettelijk, vertrouwen).

```text
Mobiel (360)                       Desktop (>=1024)
+----------------------------+     +-----------------------------------------------+
| [WonZo]     Donker  Taal   |     | [WonZo]                       Donker  Taal    |
+----------------------------+     +-----------------------------------------------+
| Home / Winkelwagen / Afrek.|     | Home / Winkelwagen / Afrekenen                |
| H1 Afrekenen               |     | H1 Afrekenen                                  |
| Intro                      |     | +---------------------+ +-------------------+ |
| [Je bestelling  EUR 63,80 v]|    | | Je gegevens (h2)    | | Je bestelling (h2)| |
| Je gegevens                |     | | velden              | | regels, totaal    | |
| ...velden...               |     | |                     | | bedenktijd, 30min | |
| Bestelling-overzicht       |     | |                     | | [Bestellen en     | |
| [Bestellen en betalen]     |     | |                     | |  betalen]         | |
+----------------------------+     +---------------------+ +-------------------+
```

Mobiel: boven de velden een ingeklapte `<details>` "Je bestelling" met het totaal in de
samenvatting (P2-9), zodat het bedrag direct zichtbaar is.

Hoe (keuze Engineer, geen vooraf gekozen oplossing): een tweede layout voor `afrekenen`
(routegroep of kopvariant op pad). Eis: de bestellingsstatuspagina (`/bestelling/...`) mag de
gewone kop houden (geruststellen, daarna doorlinken is gewenst). Zie open vraag Q2.

### 4.2 Koopblok (P2-7)

SCHERMEN eist de knop over de volle breedte met het aantal eronder. De code zet ze naast
elkaar (`AddToCart.tsx:33-52`).

```text
+------------------------------------------+
| EUR 29,99          [10% korting]         |
| Inclusief btw                            |
| v Op voorraad                            |
| [truck] 3-6 werkdagen                    |
| [i] Verzending EUR 5,95, gratis vanaf 50 |
| [          In winkelwagen             ]  |   min-h-12, volle breedte
| Aantal  [-] [ 1 ] [+]                    |   eronder
| [retour] 14 dagen bedenktijd · retour    |
+------------------------------------------+
```

### 4.3 Kop op mobiel (P2-8)

Nu: infobalk (36) + logo/knoppen (56) + zoekrij (56) + categorierij (56) ≈ 200 px
(AANNAME, niet gemeten) voordat inhoud begint. Voorstel: de infobalk blijft maar mag één regel;
de categorienavigatie blijft horizontaal scrollbaar met zichtbaar afgesneden laatste item
(geen verloop nodig), huidige categorie met `aria-current="page"` én een onderstreping (niet
alleen kleur).

---

## 5. Items (P1)

### P1-1 Kaartfocus
- Waar: `ProductCard.tsx:30`.
- Probleem: `focus-visible:outline-none` zonder vervanging; de globale regel (`globals.css:137`)
  wint waarschijnlijk, dan zit de ring om de naam, niet om de kaart. Elke kaart is één link.
- Voorstel: het patroon van `Hero.tsx:85-89` hergebruiken (ring op de `after`-laag over de
  hele kaart, `outline-offset: 2px`, kleur `--focus`); anders de klasse weghalen en een ring
  op de `article` via `has-[a:focus-visible]`.
- Acceptatie: met Tab op een kaart staat een 2 px ring (`--focus`) rond de héle kaart, in licht
  en donker, zichtbaar in contrast ≥ 3:1 (11,31:1 licht, 13,20:1 donker op surface, GEMETEN 2026-12-12
  door berekening). Er is geen `outline-none` zonder vervangende ring in `src/` (zie P3-7).
- WCAG 2.4.7, 1.4.11.

### P1-2 `text-h3` bestaat niet
- Waar: `product/[slug]/page.tsx:152` ("Tijdelijk uitverkocht"). `grep`: alleen daar gebruikt.
- Gevolg: Tailwind genereert niets; de kop is body-grootte en valt weg tussen de prijs en de uitleg.
- Voorstel: `text-h2` gebruiken (24/30, past bij andere blokkoppen op de pagina) of een H3-token
  toevoegen in BRAND.md en `globals.css`. Keuze: Q4. Voorkeur: `text-h2`, geen nieuw token.
- Acceptatie: elke `text-*`-klasse in `src/` die een typografisch token noemt bestaat in
  `globals.css`; de kop "Tijdelijk uitverkocht" is ≥ 24 px.

### P1-3 `text-label` 13 px
- Waar: `globals.css:111`; 10 plekken (kaartmerk, filterkoppen, footerkoppen, hero).
- Conflict: `BRAND.md:256,271` zegt 13 px; `SCHERMEN.md:248` en `ONDERZOEK.md § 4` zeggen niet kleiner
  dan 14 px. Gelijke autoriteit: niet zelf kiezen (`docs/AUTHORITY.md`). Geen WCAG-overtreding
  (WCAG kent geen minimumgrootte), wel een regelconflict.
- Voorstel (na besluit): label 14/16, nog steeds 600 en hoofdletters. Lijn met `text-body-sm`.
  Controleer dat de header op 360 px niet breder wordt (de themaknop zit al krap, zie
  `ThemeToggle.tsx:54`; labels staan niet in de kop, dus laag risico).
- Acceptatie: na besluit: `--text-label` en `BRAND.md` zeggen hetzelfde; geen tekst < 14 px op
  winkelschermen (te meten in de browser op 360 px, licht en donker). Q1.

### P1-4 Afrekenen met volle kop
- Waar: `[lang]/layout.tsx:76` (Header voor alle routes).
- Zie 4.1. Acceptatie: op `/afrekenen` en `/en/checkout` staan geen categorienavigatie, geen
  zoekveld, geen infobalk en geen winkelwagenlink in de kop; wel logo, taal en thema; alle
  landmarks (`header`, `main`, `footer`) en de skip-link werken nog; voettekst ongewijzigd.
  Op andere pagina's is de kop ongewijzigd. Q2.

### P1-5 Kopniveaus
- GEMETEN 2026-12-12 op de dev-server: `/tuin` en `/zoeken?q=stoel` geven h1 → h3 (kaarten), zonder h2
  ertussen. Home is goed (h2-sectie, dan h3). `ProductCard.tsx:29` is vast h3.
- Voorstel: de kaartkop krijgt een niveau-eigenschap (`h2` op categorie, subcategorie en
  zoeken; `h3` waar een h2-sectie boven staat: home, gids, uitgelicht). Alternatief: een
  verborgen h2 ("Producten") vóór het raster. Voorkeur: niveau-eigenschap, geen extra
  navigatiepunt.
- Acceptatie: op elke pagina met een productraster volgt elke kop hoogstens één niveau op de
  vorige (geen sprong h1 → h3); één h1 per pagina; te toetsen met een regelscript of axe
  (`heading-order`). Gemeten pagina's: home, categorie, subcategorie, zoeken, gids,
  product, winkelwagen, afrekenen, contact.
- WCAG 1.3.1 (en `docs/ACCESSIBILITY.md` § Semantische HTML).

### P1-6 Formulierfouten
Drie echte gaten (CheckoutView/OrderActions zijn in orde via `CustomerFields`):

a) **Samenvatting bij één serverfout** (`CheckoutView.tsx:134-137,184-188`): focus gaat naar
   een `sr-only` div met "Controleer dit veld:" zonder de veldnaam of de fout. Een schermlezer
   hoort een afgebroken zin. Voorstel: bij één fout dezelfde zichtbare samenvatting als bij
   meer dan één (met link), of focus direct op het veld, zoals bij de clientfout.
   Acceptatie: na een 400 met één veldfout wordt de naam én de uitleg van dat veld voorgelezen
   of staat de focus in dat veld met `aria-describedby` naar de foutmelding.
   WCAG 3.3.1.

b) **ReviewForm** (`ReviewForm.tsx:72,79,121`): fouten (`errorEmpty`, `errorName`,
   `errorBody`) komen in één `role="status"` onderaan, niet aan het veld; er is geen
   `aria-invalid` of `aria-describedby`; `errorName` en `errorBody` zeggen niet welk veld.
   Voorstel: fout bij het veld (`name`, tekstveld van die sectie) met `aria-invalid` en
   `aria-describedby`; bij "vul minstens één beoordeling in" de fout bij de eerste sterrengroep
   (`fieldset` krijgt `aria-describedby`); focus naar het eerste foute veld na verzenden.
   Acceptatie: elk foutgeval laat de fout zien bij het betreffende veld, in tekst, gekoppeld;
   de waarden blijven staan. WCAG 3.3.1, 3.3.3, 4.1.3.

c) **CodeField** (`CodeField.tsx:47-62`): na "Toepassen" verdwijnt het formulier; de focus valt
   terug op `body` (2.4.3, zie P2-2). De afwijzing staat in `role="status"` zonder nadruk
   buiten kleur (rood plus tekst is genoeg, maar mist een icoon, SCHERMEN § kleur niet alleen).
   Voorstel: na toepassen focus op de statusregel (`tabIndex=-1`) of op "Code verwijderen"; bij
   afwijzing een waarschuwingsicoon vóór de tekst en `role="alert"`. Het "verwijderd"-geval
   zet de focus terug op het invoerveld.
   Acceptatie: focus is na toepassen en na verwijderen op een bestaand element in het
   paneel; een afgewezen code wordt meteen voorgelezen en heeft icoon plus tekst.

### P1-7 Stille `disabled`
- Waar: `QuantityStepper.tsx:54,75` (min 1, max voorraad of `MAX_QUANTITY`).
- Probleem: `docs/ACCESSIBILITY.md` en `frontend.md`: een knop die niet kan zegt waarom. Nu is de
  knop uit de tabvolgorde en zonder uitleg; de klant weet niet of voorraad of limiet de reden is.
- Voorstel: `aria-disabled="true"` (blijft focusbaar), klik doet niets behalve een melding in
  het bestaande foutvlak onder het veld (`role="status"`): bij min "Minder dan 1 kan niet. Wil je
  het product weg? Gebruik de prullenbak." (in de winkelwagen; op de productpagina alleen
  "Minder dan 1 kan niet."), bij max "Meer dan {max} kan niet: zoveel hebben we op voorraad / zoveel mag per bestelling".
  Visuele stijl van disabled blijft (`text-muted`, geen cursor-actie).
- Acceptatie: bij waarde 1 én bij maximum zijn de knoppen met Tab bereikbaar, melden "niet
  beschikbaar" (`aria-disabled`), en een klik of Enter zet een voorleesbare uitleg zonder dat
  het aantal verandert. Tekst bestaat in NL en EN.

---

## 6. Items (P2)

- **P2-1 Aantalfout niet voorgelezen** (`QuantityStepper.tsx:79-83`): de melding verschijnt
  zonder live-regio, alleen `aria-describedby` (wordt alleen bij focus voorgelezen). Voorstel:
  de `<p>` krijgt `role="alert"` (komt na blur, dus niet storend) of staat in een bestaande
  live-regio. Acceptatie: typ "99" in het aantal en verlaat het veld: schermlezer meldt de
  fout zonder dat de focus terug hoeft.
- **P2-2 Focus bij verdwijnend element**: `CodeField` (zie P1-6c); `OrderActions.tsx:136-151`:
  "Nee, behouden" verwijdert het paneel en de focus is weg; na annuleren of opslaan idem.
  Voorstel: focus terug naar de knop die het paneel opende (of de statusregel). Acceptatie: na
  elke sluit- of bevestigactie staat de focus op een zichtbaar, logisch element.
  WCAG 2.4.3.
- **P2-3 Houdtijd op afrekenen** (D-22, 2.2.1): de 30 minuten gaan in na "Bestellen en
  betalen"; de melding staat nu alleen in de winkelwagen. Voorstel: dezelfde zin
  (`cart.holdNote`) bij de verzendknop op afrekenen, vóór de knop, plus op de statuspagina de
  bestaande "betaal tot {tijd}". Geen afteller (D-35: geen nep-urgentie; een tijdlimiet is hier
  echt, maar een lopende teller vergroot druk). Acceptatie: bij de submitknop staat de tekst
  "{minutes} minuten" (NL en EN, uit `SNAPSHOT_VALID_MINUTES`); de knop verwijst ernaar met
  `aria-describedby`. Of dit onder 2.2.1 valt (limiet gezet door ons, de klant kan opnieuw
  bestellen): AANNAME, voorleggen (Q6).
- **P2-4 `aria-disabled` zonder bewaking**: `OrderActions.tsx:75-91` (`pay`, `cancel`) en
  `CheckoutView.tsx:299` (`busy` van de offerte) zetten `aria-disabled` maar de klik werkt
  door; bij `busy` ontbreekt de uitleg. Voorstel: `if (busy) return` in de handlers, en bij
  `busy` op afrekenen een `role="status"`-tekst "We werken je totaal bij…" (sleutel
  `cart.updating` bestaat). Acceptatie: dubbel klikken geeft één verzoek (naast de serverkant,
  `docs/IDEMPOTENCY.md`); de knop zegt waarom hij wacht.
- **P2-5 Lege categorie zonder weg** (`Listing.tsx:165-166`): `StateMessage` zonder `action`
  als de hele categorie leeg is. Voorstel: link "Bekijk alle categorieën" (naar home) of naar de
  overkoepelende categorie. Acceptatie: elke lege staat in de winkel heeft minstens één link naar
  een andere pagina (`docs/SCHERMEN.md § Leeg`).
- **P2-6 Afrekenen: kleine winsten**
  - Laden is `<p role="status">` (`CheckoutView.tsx:83,89`): skelet van het formulier en
    overzicht (zelfde vorm als `CartView.Loading`), hergebruik, geen nieuw patroon.
  - Eén regel boven het formulier: "Alle velden zijn verplicht." (NL) / "All fields are
    required." (EN). Nu is dat nergens gezegd (3.3.2).
  - Telefoon: hint zegt "Alleen voor de bezorger, als die je nodig heeft." maar het veld is
    verplicht (`customer.ts`: BigBuy heeft het nodig). Voorstel: "Alleen voor de bezorger.
    Verplicht, omdat de vervoerder het nodig kan hebben." Of het veld verplicht moet zijn: Q7.
  - Postcode: `inputmode` en `autocomplete="postal-code"` staan al; voeg niets toe. Postcode
    opzoeken (adres automatisch invullen, `SCHERMEN`) vraagt een externe dienst: open vraag Q5.
  - Acceptatie: elk punt zichtbaar op 360 px en 1280 px in NL en EN; skelet heeft geen
    layoutverschuiving (CLS < 0,1) bij het inladen van het formulier.
- **P2-7 Koopblok**: zie 4.2. Acceptatie: knop `min-h-12`, volle breedte, aantal eronder, op
  360 px zonder horizontaal scrollen; de toevoeg-melding blijft `role="status"`.
- **P2-8 Kop**: zie 4.3. Acceptatie: op 360 px past de rij logo + thema + taal + winkelwagen
  op één regel; huidige categorie heeft `aria-current="page"`; bij 200 % zoom blijft alles
  bereikbaar.
- **P2-9 Mobiel totaal in beeld**: winkelwagen en afrekenen tonen het overzicht pas ná de
  regels of velden (`CartView.tsx:107`, `CheckoutView.tsx:166`). Voorstel (geen vaste balk):
  op afrekenen een `<details>` "Je bestelling · EUR x" bovenaan (hergebruik van `Disclosure`-stijl);
  op de winkelwagen het totaal in de kop van het overzicht al boven de vouw bij ≤ 3 regels is
  genoeg. Een vaste balk onderaan alleen als de eigenaar dat wil (Q8) en dan met
  `scroll-padding-bottom` zodat focus niet verborgen raakt (2.4.11).
  Acceptatie: bij 360 px is het totaalbedrag zichtbaar zonder te scrollen op afrekenen.
- **P2-10 Placeholder** (`Header.tsx:25`): geen kleur gezet; de browserstandaard is in het donkere
  thema niet gemeten (AANNAME). Voorstel: `placeholder:text-muted` (5,90:1 licht, 6,75:1 donker
  op surface, GEMETEN 2026-12-12). Het zichtbare label is de knop "Zoeken"; het sr-only label blijft.
  Acceptatie: placeholdercontrast ≥ 4,5:1 in beide thema's.

## 7. Items (P3)

- **P3-1 Sterren** (`ReviewForm.tsx:26-29`): gekozen staat is alleen kleur (accent tegen
  surface). Voorstel: gevuld ★ tegenover leeg ☆ (andere glyph) naast de kleur. Acceptatie:
  zichtbaar verschil in grijsschaal.
- **P3-2 `error.tsx`** (`[lang]/error.tsx:4-5`): importeert beide JSON-bestanden volledig
  (692 regels per taal) in de clientbundel. Impact niet gemeten. Alleen oplossen als de meting
  er reden voor geeft (alleen de `error`-sleutels meegeven kan via de server). `global-error.tsx`
  ontbreekt: een fout in de root layout geeft de standaardpagina van Next zonder merk of taal.
  Voorstel: kleine `global-error.tsx` met eigen `<html lang>`, kop, tekst NL+EN, knop. Acceptatie:
  een geforceerde fout in de layout toont een leesbare pagina met één actie.
- **P3-3 Samenvatting-links** (`CheckoutView.tsx:177`): `href="#checkout-veld"` scrolt, maar zet de
  focus niet altijd op het veld. Voorstel: `onClick` met `focus()`. Acceptatie: klik of Enter op
  de link zet de focus in het veld.
- **P3-4 ThemeToggle**: controleren met NVDA of VoiceOver dat de naam klopt ("Donker thema" op
  lichte pagina, "Licht thema" op donkere) en dat na wisselen de naam bijwerkt. Geen
  `aria-pressed`.
- **P3-5 Kaart zonder artikelnummer**: SCHERMEN (§ Categorie) zegt "beeld, naam, artikelnummer,
  voorraad, prijs, levertijd"; de kaart toont merk in plaats van nummer. Eigenaar bevestigt of
  het merk de bedoeling is (Q9); `docs/SCHERMEN.md` of de kaart aanpassen.
- **P3-6 Annuleren**: de bevestigknop krijgt de focus (`OrderActions.tsx:68-70`), terwijl
  het de destructieve keuze is. Voorstel: focus op "Nee, behouden". Acceptatie: Enter direct na
  openen annuleert niets.
- **P3-7 Bewaking zonder nieuwe dependency**: Vitest-tests die broncode lezen (zoals
  `tests/unit/theme.test.ts` al deelt): (a) elke `text-*`-typografieklasse bestaat in
  `globals.css`; (b) `outline-none` komt in `src/components` alleen voor met een vervanging;
  (c) elke sleutel in `messages/nl.json` staat ook in `en.json` (bestaat grotendeels in
  `i18n.test.ts`; controleer dat het de bouw faalt). Acceptatie: de tests falen bij het
  terugdraaien van P1-1 en P1-2.

---

## 8. Staten (alle schermen die raken)

| Scherm | Laden | Leeg | Fout | Gevuld | Succes |
|---|---|---|---|---|---|
| Categorie / zoeken | skelet (bestaat) | StateMessage (+link, P2-5) | `error.tsx` | grid | n.v.t. |
| Product | geen skelet (404 en 308 hangen eraan, zie §2) | n.v.t. | `unavailableTitle` | koopblok | "Toegevoegd aan je winkelwagen" (live-regio) |
| Winkelwagen | skelet (bestaat) | `emptyTitle` + link | `errorTitle` + "Opnieuw proberen" | regels | n.v.t. |
| Afrekenen | skelet (P2-6) | cart-leeg-melding | veldfouten, samenvatting, `problem`-blok | formulier | doorsturen naar Mollie (`toPayment`) |
| Beoordelen | n.v.t. | n.v.t. | veldfouten (P1-6b) | formulier | `thanksTitle`, focus erop (bestaat) |

## 9. Microcopy (nieuw, NL en EN)

| Sleutel (voorstel) | NL | EN |
|---|---|---|
| `cart.minReached` | Minder dan 1 kan niet. Wil je het product weg? Gebruik de prullenbak. | You cannot go below 1. To remove the product, use the bin. |
| `cart.minReachedProduct` (productpagina) | Minder dan 1 kan niet. | You cannot go below 1. |
| `cart.maxReached` | Meer dan {max} kan niet: dat is het maximum voor dit product. | You cannot add more than {max}: that is the maximum for this product. |
| `checkout.allRequired` | Alle velden zijn verplicht. | All fields are required. |
| `checkout.phoneHint` (wijzigt) | Alleen voor de bezorger. Verplicht, omdat de vervoerder het kan nodig hebben. | Only for the carrier. Required, because the carrier may need it. |
| `checkout.holdNote` (bij knop) | hergebruik `cart.holdNote` met `{minutes}` | idem |
| `checkout.orderSummaryToggle` | Je bestelling · {total} | Your order · {total} |
| `checkout.updating` | We werken je totaal bij… | We are updating your total… |
| `listing.emptyAllAction` | Bekijk alle categorieën | See all categories |
| `reviews.errorStars` | Kies minstens één beoordeling. | Choose at least one rating. |
| `a11y.skipToContent` (bestaat) | Naar de inhoud | Skip to content |

De Engelse tekst is gemiddeld 10 tot 20 % langer ("Your order · {total}"); ontwerp op de
langste. Alle sleutels moeten in beide bestanden (bouw faalt anders).

## 10. Toegankelijkheid: checklist (status na audit)

| Punt | Status |
|---|---|
| Skip-link, landmarks (`header`, `nav`, `main`, `footer`), `lang` op `html` | OK (`layout.tsx`) |
| Eén h1 per pagina | OK (GEMETEN 2026-12-12 op 7 pagina's) |
| Koppen in volgorde | NIET OK (P1-5) |
| Focus zichtbaar | Deels (P1-1); globale ring `globals.css:137` OK |
| Focus niet verborgen door vaste balk (2.4.11) | OK nu (geen vaste balk); bewaken bij P2-9 |
| Klikdoelen ≥ 44 px | OK in de onderzochte componenten |
| Contrast licht en donker | OK, GEMETEN 2026-12-12 door berekening: muted 5,48 tot 7,59; in-stock 5,38 en 7,38; danger op danger-soft 6,51 en 6,92; warning op warning-soft 5,61 en 7,18; accent-contrast 4,90 en 6,11; veldrand `border` 3,50 tot 4,09 (≥ 3:1). Placeholder niet gemeten (P2-10) |
| Foutmeldingen gekoppeld | Deels (P1-6) |
| Knop die niet kan zegt waarom | NIET OK (P1-7, P2-4) |
| Dialog (`ProductGallery`) | OK in code: native `<dialog>` met `showModal`, naam, Esc (native), focus naar sluitknop (`autoFocus`), terug naar opener (`onClose`). Niet in browser getest; AANNAME voor focusterugkeer na sluiten met backdropklik |
| Uitklappaneel | OK: `Disclosure` en filters via `<details>` |
| `prefers-reduced-motion` | OK (`globals.css:145`) |
| 320 px en 200 % zoom | Niet gemeten; handmatig testen (zie § 11) |
| Tabellen met `th scope` | OK op productpagina |
| Afbeeldingen alt | OK: kaartfoto = naam, winkelwagenfoto decoratief `alt=""` met `aria-hidden` link |
| Tijdslimiet | Te beoordelen (P2-3) |
| Geen carrousel, pop-up of nep-urgentie (D-35) | OK; ontwerp voegt er geen toe |

## 11. Acceptatiecriteria voor Engineer en Tester (bundel)

1. Alle P1-criteria hierboven zijn vervuld, NL en EN, licht en donker.
2. Toetsenbordronde zonder muis: home → categorie → product (aantal wijzigen, toevoegen)
   → winkelwagen (aantal, code, verwijderen) → afrekenen (foute velden, goede velden) →
   knop. Geen toetsenbordval, focus altijd zichtbaar en niet kwijt.
3. Schermlezer (NVDA Windows, VoiceOver iOS): afrekenen en beoordelingsformulier doorlopen; foutmeldingen,
   code-uitkomst, aantalgrenzen en toevoegmelding worden voorgelezen.
4. 320 px en 200 % zoom: geen horizontaal scrollen op home, categorie, product, winkelwagen,
   afrekenen (uitgezonderd de categorierij die horizontaal scrolt, bewust).
5. `pnpm lint`, `typecheck`, `test`, `build` groen; nieuwe P3-7-tests aanwezig.
6. CLS < 0,1 en LCP < 2,5 s (nagebootste 4G) op product en categorie na de wijzigingen
   (meting door Tester; AANNAME tot dan).
7. Geen nieuwe dependency zonder de akkoordregel (zie Q3).

## 12. Raakvlakken voor WZ-2 (SEO, AEO, GEO), kort

- Kopniveaus op lijstpagina's (P1-5) raken SEO en voorlezers van AI-antwoorden.
- `error.tsx`/`global-error` en 404-status: geen `loading.tsx` bij productpagina (zie §2).
- Kaartkoppen als h2 maakt productnamen als sectiekoppen zichtbaar; WZ-2 beoordeelt of dat wenselijk is.

---

## 13. Open vragen voor de eigenaar

| Id | Vraag | Voorstel |
|---|---|---|
| Q1 | `text-label` 13 px (BRAND) of 14 px (SCHERMEN/ONDERZOEK)? Conflict tussen gelijke documenten. | 14 px; BRAND.md aanpassen. |
| Q2 | Afrekenen met slanke kop (logo, taal, thema)? Mag het winkelwagenicoon blijven? Moet de statuspagina de gewone kop houden? | Slank op afrekenen; gewone kop op statuspagina. |
| Q3 | Playwright en axe (`@axe-core/playwright`) toevoegen? D-17 noemt Playwright, maar het zit niet in `package.json`. Nieuwe dependencies, dus vragen; zonder Playwright blijft handmatig plus bronscripts (P3-7). | Ja, beide, versies te bepalen na de vraag; dan e2e voor de trechter en axe op 6 pagina's. |
| Q4 | "Tijdelijk uitverkocht": `text-h2` gebruiken of een H3-token toevoegen aan BRAND? | `text-h2`. |
| Q5 | Adres invullen uit postcode en huisnummer (SCHERMEN) vraagt een externe dienst of dataset: privacy en kosten. Wel of niet? | Voorlopig niet; wel de velden in de Nederlandse volgorde laten. |
| Q6 | Telt de 30 minuten (D-22) als tijdslimiet onder WCAG 2.2.1, of is het een systeembeperking? Zo ja, is "melding bij de knop" genoeg of is verlengen nodig? | Melding bij de knop (P2-3); geen afteller. |
| Q7 | Moet het telefoonnummer verplicht blijven (BigBuy)? Zo niet: veld optioneel. | Alleen verplicht houden als BigBuy het eist (te meten). |
| Q8 | Vaste balk met totaal en knop onderaan op mobiel (winkelwagen/afrekenen)? Kost ruimte en kan focus afdekken. | Nee; ingeklapt overzicht bovenaan (P2-9). |
| Q9 | Kaart toont merk, SCHERMEN vraagt artikelnummer. Welke? | Merk laten staan; SCHERMEN aanpassen. |
| Q10 | Koopblok: knop volle breedte met aantal eronder (SCHERMEN) of naast elkaar (nu)? | Zoals SCHERMEN. |
| Q11 | Btw-bedrag in het totaal (SCHERMEN) hangt aan D-15 (boekhouder). Wanneer? Niet in WZ-1. | Buiten scope. |

## 14. Wat ik niet heb kunnen verifiëren

- Geen browsercontrole: focusring op kaart (P1-1), focusterugkeer in de galerij na backdropklik,
  daadwerkelijke kopgrootte op 360 px, placeholderkleur in donker. Een dev-server draaide op
  `localhost:3000` (HTML-structuur gemeten met `curl`), maar schermafdrukken en toetsenbord
  waren hier niet mogelijk.
- Schermlezergedrag (NVDA, VoiceOver) en 200 % zoom/320 px: niet getest.
- LCP en CLS: niet gemeten.
- `ProductReviews`, `ReviewList`, `ReturnForm`, `Hero` (behalve de focusregel), statuspagina
  `bestelling/[token]` en `retour`: alleen op koppen en patroon bekeken, niet volledig doorgelopen.
- Of `error.tsx` de bundel merkbaar groter maakt: niet gemeten.
