# WZ-7 — Testrapport

## Samenvatting

**Deel 1 (bouwstap 1 tot en met 5): geslaagd.** `GEMETEN` 2026-12-31, dev-server,
niet-gecommitte werkmap. Alle criteria van deel 1 zijn gehaald; AC-10 met een
kanttekening bij "Akkoord: terugbetalen", AC-15 met een kanttekening bij de
inkoopfout terwijl inkopen uit staat, AC-16 zonder echt versturen. AC-13 hoort
bij deel 2. `pnpm build` draait de lead; niet gedaan in deze meting.

Geen blokkerende of hoge bevindingen. Vier lage (zie § Restgevallen).

**Vóór WZ-7 gevonden, intussen opgelost:** bij een retour verstuurde "Controleer"
de terugbetaling meteen (`GEMETEN` 2026-12-31 op `fe3bc7a`; oorzaak: React
hergebruikte de knop). Opgelost in `ecd1566` (`fix/retour-bevestiging`); na de
verbouwing opnieuw gemeten, zie AC-17. Dat de live site zich zo gedroeg is een
`AANNAME`: alleen lokaal gemeten.

## Omgeving en commit

- Branch `feature/wz-7-beheerpaneel`. Nulmeting op `fe3bc7a`; na-meting op
  `ecd1566` plus de niet-gecommitte wijzigingen van deel 1.
- `localhost:3000` (dev-server, lokale doorgang, rol eigenaar), Chromium via
  Playwright, breedtes 320, 360, 768, 1024 en 1280 px (hoogte 740 tot en met
  360, anders 900); extra 640×450 als benadering van 200 % zoom bij 1280×900.
- Testgegevens in de dev-database.

## Nulmeting

Script en uitvoer (buiten de repo, met klantgegevens uit de testdata):
`C:\Users\Roksess99\AppData\Local\Temp\claude\s\183666001112\scratchpad\wz7-meting`
(`meet.cjs`, `vergelijk.cjs`, `voor\meting.json`, `voor\shots\`). De map kan bij
opruimen verdwijnen.

Opnieuw draaien (Git Bash):

```bash
cd /c/Users/Roksess99/AppData/Local/Temp/claude/s/183666001112/scratchpad/wz7-meting
node meet.cjs na                # alles
node meet.cjs na --aanvullen    # alleen wat ontbrak of mislukte
node vergelijk.cjs voor na      # AC-11 en AC-15; schrijft na/tekst-verdwenen.txt
```

**Let op de database.** Tijdens de derde volle meting (4 tegelijk) in ongeveer
tien minuten gaven de pagina's 500 met `max_connections_per_hour`, en `/api/health` meldde
de dev-database als onbereikbaar. Ongeveer 5 minuten na de eerste controle was
ze terug. Het script draait nu 2 pagina's tegelijk, stopt als de database niet
bereikbaar is en keurt een slecht geladen pagina af. Een volle meting met 2
tegelijk is niet in zijn geheel gedraaid (geschat ongeveer 4 minuten, `AANNAME`);
draai er niet meer dan nodig.

Het script doet alleen GET: elk ander verzoek wordt geblokkeerd en elk
versturen van een formulier wordt in de browser tegengehouden en geteld.

### Checks (`GEMETEN` 2026-12-31)

| Stap | Voor | Na |
|---|---|---|
| lint, typecheck, messages, validate | OK | |
| test | OK, 40 bestanden, 548 tests | |
| build | niet gedraaid (dev-server loopt, database net vol) | |
| audit | niet nodig, `package.json` ongewijzigd | |

### Kerncijfers (`GEMETEN` 2026-12-31)

25 pagina's: elke menupagina, tabbladen, productartikel, account, inloggen en 8
bestellingen (19 hold, 20 meer dan 10 % duurder, 21 inkoop mislukt, 10 en 9
open retour, 14, 16, 12). Alle gaven 200.

**Zijwaarts scrollen (document)**

| Pagina | 320 | 360 | 768 en breder |
|---|---|---|---|
| Prijzen | 552 | 552 | geen |
| Productteksten | 512 (ook `div` 512>288) | 512 (512>328) | geen |
| Facturen | 381 | 381 | geen |
| Bestelling 10 | 334 | geen | geen |
| Bestelling 12 | 331 | geen | geen |

Bestellingen 10 en 12 op 320 staan niet in de UX-spec: de blokken "Artikelen"
en "Afleveradres" steken uit. Mail: na openen van "Tekstversie" scrollen 3
`pre`-blokken (tot 425>240 op 320, 425>280 op 360).

**Kop en menu**

| | 320 en 360 | 768 en 1024 | 1280 |
|---|---|---|---|
| Kop zonder de lokale balk | 235 px | 155 px | 115 px |

- Menulinks 24 px; 14 klikdoelen onder 44 px in de kop, op elke pagina.
- `aria-current` in het menu: 0 op elke pagina. Skip-link: nergens; de eerste
  Tab geeft "WonZo beheer".

**Klikdoelen onder 44 px in `main`, 360 px, dichte pagina** (links midden in een
zin niet meegeteld)

| Pagina | Aantal | Pagina | Aantal |
|---|---|---|---|
| Logboek | 39 | Facturen, Bestellingen | 5 |
| Overzicht | 21 | Beoordelingen, Statistieken, Retouren-afgerond | 3 |
| Bestellingen afgerond | 15 | Bestelling 9, 10, 12, 14, 16, 20, 21 | 2 |
| Prijzen | 14 | Bestelling 19 | 1 |
| Mail | 13 | Productteksten (2x), Beheerders, Account, Inloggen | 0 |
| Kortingen | 12 | Retouren | 6 |

Vooral lijstlinks (20 tot 24 px) en velden (41 tot 42 px). De volledige lijst
per pagina en breedte staat in `meting.json` (`small`, `smallOpened`).

**Paginahoogte op 360:** mail 11303, productteksten 8195, logboek 7579,
overzicht 4591, statistieken 3878, bestelling 9 3682, bestelling 10 3542,
kortingen 3267.

**Op 360×740**

| Meting | y (px) |
|---|---|
| Overzicht: "Vraagt aandacht" | 1027 |
| Bestellingen: kop Retouren | 2146 tot 2410 |
| Bestelling 10 / 9: eerste retourknop | 2750 / 2814 |
| Bestelling 21: eerste actieknop / inkoopfout | 579 / 1966 |

**Technische woorden** zichtbaar (alles opengeklapt): `customer`, `system` en/of
`provider` op alle 8 bestelpagina's (1 tot 11 keer per pagina). `admin:<cijfers>`
nergens.

**Focus na openen van een bevestiging:** `body`. Uitzonderingen: na "Controleer"
staat de focus op de verzendknop "Ja, betaal … terug"; bij Beoordelingen blijft
ze op de knop.

**Consolefouten:** geen. **Verborgen waarden die per laadbeurt wisselen:** geen.

**Formulieren (voor AC-11)**, unieke varianten: beoordelingen 14, retouren 7,
kortingen 6, beheerders 4, bestelling 9 3, bestellingen 10, 14 en 20 elk 2, de
rest 0 of 1. Veldnamen en waarden staan in `meting.json` (`forms`).

## Na de bouw

Scripts en uitvoer in dezelfde map: `meet.cjs na`, `vergelijk.cjs voor na`,
`ac15.cjs`, `extra.cjs retour|focus|nav|axe|mock`; logs `na*.log`, cijfers
`na\meting.json`, beelden `na\shots\`. `meet.cjs` kreeg alleen een stop na drie
laadfouten op rij (origineel: `meet.voor.cjs`); de meetregels zijn gelijk.
Elk niet-GET-verzoek is in de browser afgebroken of lokaal beantwoord; er is
niets verstuurd.

### Checks (`GEMETEN` 2026-12-31)

| Stap | Voor | Na |
|---|---|---|
| lint | OK | OK (0 fouten, 1 waarschuwing in `.claude/scripts/check.mjs`, niet uit deze wijziging) |
| typecheck | OK | OK |
| test | 40 bestanden, 548 tests | OK, 562 tests |
| messages, validate | OK | OK (650 sleutels per winkeltaal; guard 81/81) |
| build | niet gedraaid | niet gedraaid: doet de lead |
| test:db | niet gedraaid | niet gedraaid |
| audit | niet nodig | niet nodig, `package.json` ongewijzigd |
| test:e2e | — | niet gedraaid: geen winkelscherm geraakt |

### Acceptatiecriteria: voor → na

| AC | Voor | Na | Oordeel en bewijs |
|---|---|---|---|
| AC-1 geen zijwaarts scrollen | 5 pagina's, mail-`pre` | 0 | **Gehaald.** 25 pagina's × 5 breedtes, dicht en alles opengeklapt: geen document of element in `main` scrollt zijwaarts; ook niet op 640 px of met open menu |
| AC-2 klikdoelen 44 px | tot 39 per pagina, menu 24 px | 0 | **Gehaald.** 0 onder 44 px op 125 pagina-breedtes, dicht en open; open menu 0 (75 metingen) |
| AC-3 één `aria-current` | 0 | 1 | **Gehaald.** 1 op elke menupagina; op `/beheer/bestellingen/1` "Bestellingen". `inloggen` heeft er 0: staat niet in het menu |
| AC-4 kop, menuknop, Esc, zijbalk | 235 / 155 / 115 px | 57 px | **Gehaald.** 320 tot 768: 57 px, `aria-expanded` false → true → false, Esc zet de focus op de knop, een gekozen link sluit. 1024 en 1280: zijbalk 240 px, geen knop, 13 links |
| AC-5 "Naar de inhoud" | ontbreekt | aanwezig | **Gehaald.** Eerste Tab (48 px hoog), Enter → `#inhoud`, volgende Tab in `main`; zes breedtes |
| AC-6 `navGroups` per rol | bestaat niet | 3 rollen | **Gehaald.** `tests/unit/admin-nav.test.ts` groen; geen regel met `requirePage`/`requireAction` gewijzigd. Boekhouder en marketing niet in de browser |
| AC-7 "Vraagt aandacht" in eerste scherm | y 1027 | y 459 | **Gehaald** op 360×740 met 1 rode melding. Alle vier meldingen staan er nog |
| AC-8 fout boven knoppen, retour binnen 2 schermen | fout 1966, knop 579; retourknop 2750 en 2814 | fout 369, knop 565 (21); knop 637 (20); retourknop 705 (10) en 749 (9) | **Gehaald** voor de twee inkoopgevallen in de data (21 weigert, 20 te duur). "Opgegeven" en "onbekend" alleen door unit-tests (`admin-order.test.ts`), niet op het scherm |
| AC-9 geen technische woorden | 8 van 8 bestelpagina's | 0 van 8 | **Gehaald.** Geen `customer`, `system`, `provider` of `admin:<cijfers>`, alles opengeklapt |
| AC-10 focus bij bevestigingen | `body` | op de tekst | **Gehaald, met kanttekening.** Alle openknoppen op `/retouren` en 8 bestelpagina's, 360 en 1280: "Toch niet" zet de focus terug op de openknop. Openen zet de focus op de bevestigingstekst, behalve bij "Akkoord: terugbetalen": daar op het bedragveld, en pas na "Bedrag controleren" op de tekst met het bedrag. Schermen van deel 2: deel 2 |
| AC-11 formulieren gelijk | vastgelegd | gelijk | **Gehaald.** Zelfde aantal varianten op alle 25 pagina's; enige verschil: de voorgevulde begin- en eindtijd bij Kortingen (13:00 → 14:00, het uur van meten). `actions.ts`, `src/lib/**` en route handlers zonder diff; geen `name` verwijderd |
| AC-12 bedrag, reden, niets ingeklapt | vastgelegd | gelijk | **Gehaald** voor deel 1. Elke geldbevestiging noemt het bedrag in tekst en knop en heeft het redenveld (retour: bij een lager bedrag); 0 rode of okeren meldingen en 0 `required`-velden in een dichte uitklapper |
| AC-13 `details` en `required` | n.v.t. | — | **Deel 2.** In deel 1 zit geen formulier in een uitklapper. Wel nagemeten dat een afgekeurd formulier zijn waarden houdt (hieronder) |
| AC-14 checks groen | groen zonder build | groen zonder build | **Gehaald voor lint, typecheck, test, messages, validate.** Build: lead |
| AC-15 niets verdwenen | tekst vastgelegd | nagelopen | **Gehaald, met kanttekening.** Zie hieronder |
| AC-16 knoppen na "Pakket ontvangen" | niet gemeten | volgen | **Gehaald op code en nabootsing.** `/beheer/retouren`: bij een zachte navigatie de status in de serverrespons herschreven naar `RECEIVED`; zonder herladen (zelfde document) verschijnt "Akkoord: terugbetalen". Code: `ReturnActions` blijft gemonteerd, `actions.ts` doet `revalidatePath`. Niet echt verstuurd; de bestelpagina alleen op code |
| AC-17 niets vóór "Ja, betaal … terug" | "Controleer" verstuurde meteen | 0 | **Gehaald.** `/retouren` en `/bestellingen/9`, 360 en 1280: klik, dubbelklik, Enter, Enter vasthouden in het veld en op de knop, spatie: 0 verzoeken. Na "Ja" 1 server-actie (plus 1 foutmeldingsverzoek van de dev-server door het afbreken) |

**AC-15, de verdwenen regels per soort.** Alle cellen van Facturen, Prijzen en
Productteksten staan er nog (nu als blokken); de btw-bedragen zijn gelijk.

| Regels | Oordeel |
|---|---|
| Waarschuwingen mail en inkopen, `(D-04)`, `(D-15)`, `(D-21)`, `(SUPPLIER_ORDERING)` | hernoemd (technische naam nu "Voor je bouwer: …") |
| "Controleer", "Mail bekijken", "Ons ordernummer bij BigBuy", "bevroren" | hernoemd |
| `customer`, `system`, `systeem`, `provider`, `betaaldienst` in geschiedenis en logboek | hernoemd |
| "Nog geen factuur …", "Nog geen inkooporder …" | herschreven (correctie 5) |
| "Uiterlijk terugbetalen: …" op het overzicht | verplaatst naar een eigen regel; bij verlopen termijn rood "Termijn … verlopen" |
| "Mag betaald worden tot …" op bestelling 19 | bewust weg (spec: niet tonen als er geld binnen is); erbij: "Betaald: € 10,00. De bestelling is € 14,76." |
| "Wordt elk half uur opnieuw geprobeerd … waardeer op … dan kies jij" (00021) | vervangen door "Automatisch inkopen staat nu uit." (correctie 1). Het advies wat te doen is **kwijt** zolang inkopen uit staat: bevinding 1 |
| Datum en tijd ("Gemeten om", looptijd bij Kortingen) | ruis |

**Feedback na een handeling** (nagemaakte antwoorden, niets verstuurd; 360 en
1280): knop toont "Bezig…" met `aria-disabled`, een tweede klik geeft geen
tweede verzoek; gelukt en fout verschijnen in beeld met ordernummer of
retournummer en krijgen de focus, ook als het formulier weg is; bij "reden
ontbreekt" en "bedrag buiten bereik" staat de fout bij het veld en blijven de
waarden staan. Het echte verversen van de pagina is niet nagebootst.

### Koppen, 200 %, console, axe (`GEMETEN` 2026-12-31)

13 menupagina's en bestellingen 21 en 9, op 360, 640 en 1280 px:

- koppen: overal één `h1`, geen overgeslagen niveau;
- 640 px (200 %): geen zijwaarts scrollen, kop 57 px met menuknop;
- consolefouten: 0;
- axe (WCAG 2 A/AA, 2.1, 2.2; zonder mail-iframes): alleen op het overzicht
  `list` (serious, 2 lijsten): `HealthAlerts` geeft `li` de rol `alert` of
  `status` (bevinding 2). Alle andere: 0.

### Kerncijfers op 360 px: paginahoogte

| Pagina | Voor | Na |
|---|---|---|
| Overzicht | 4591 | 4632 |
| Bestelling 9 / 10 | 3682 / 3542 | 2570 / 2526 |
| Mail | 11303 | 11105 |
| Logboek | 7579 | 8215 |
| Productteksten | 8195 | 15945 |

## Regressie

- Wijzigingen alleen in het beheer, `messages/beheer/nl.json`, documenten en
  tests; gedeeld met de winkel alleen `src/components/icons.tsx` (6 regels
  erbij). Proxy, winkelwagen, afrekenen, orders en geplande taken niet geraakt.
- `submitsOnOpen` (openklappen verstuurt een formulier): voor "Controleer", na
  geen. Dubbelklik op elke openknop van deel 1: 0 verzoeken.
- Verborgen waarden die per laadbeurt wisselen: geen.

## Conventiecheck

- Geen `console.log`, `any` of losse hexkleur in de toegevoegde regels.
- Geen nieuwe dependency; `.env.example` en `package.json` ongewijzigd.
- Teksten in `messages/beheer/nl.json` (beheer is alleen Nederlands).
- `docs/BEHEER.md` en `docs/BRAND.md` gewijzigd; inhoud niet beoordeeld
  (Reviewer).
- In de werkmap staat een niet-gevolgd `AGENTS.md` met een blok van Next.js
  zelf; hoort niet bij WZ-7 (bevinding 4).

## Restgevallen en voorbehouden

**Bevindingen (alle laag)**

1. Staat inkopen uit en is een inkoop eerder geweigerd, dan zegt de regel op het
   overzicht en de melding op de bestelpagina alleen wat er mis is, niet wat te
   doen (`purchaseNoticeText`, geval `failing-off`, geeft geen tekst). Volgt
   correctie 1; `docs/BEHEER.md` vraagt per regel ook wat te doen.
2. axe `list` op het overzicht. Het patroon (`li` met `role`) stond al in de
   oude `HealthAlerts` (gelezen in de diff; in de nulmeting is geen axe gedraaid).
3. Productteksten is op de telefoon bijna twee keer zo hoog (100 artikelen als
   blokken). Stap 6 (deel 2) raakt dit scherm.
4. `AGENTS.md` niet meecommitten zonder dat daar bewust voor gekozen is.

**Na de nameting (2026-12-31):** 1 en 2 zijn opgelost, en 11 punten uit de
UX-controle zijn verwerkt. Daarna opnieuw gemeten door de Engineer op overzicht,
bestellingen, retouren en bestelling 9, 10, 14, 19, 20 en 21 (320 tot en met
1280 px): niet zijwaarts, niets onder 44 px, AC-17 0 verzendingen. axe is niet
opnieuw gedraaid. `check.mjs` met build: OK (lead). Review: 0 blokkerend.

**Niet gemeten**

- Alleen rol eigenaar via de lokale doorgang; boekhouder, marketing, uitloggen,
  een echt account, opzetten en een geldige uitnodiging niet.
- Geen echte server-actie: succes en fout zijn nagemaakte antwoorden.
- Inkoopgevallen "opgegeven na 24 uur" en "antwoord onbekend", een
  vastgehouden bestelling met terugboeking en "creditnota ontbreekt": niet in de
  testdata.
- Geen echte telefoon, Safari, schermlezer of echte browserzoom (640 px is een
  benadering). Contrast alleen door axe; de narekening in BRAND niet
  gecontroleerd. Dev-server, geen productiebouw.
- De volle meting liep één keer tot de verbindingslimiet van de dev-database
  (alle pagina's op één na klaar); bestelling 16 en 12 zijn daarna aangevuld.
  De eerste uitvoer staat in `na\meting.run1.json`.

Gebruikte skills: geen.

## Deel 2 (stap 6 en 7), 2026-12-31

Gemeten door de Engineer in Chromium op 320, 360, 768, 1024 en 1280 px, dicht en
met alles opengeklapt; de Reviewer las de code (0 blokkerend, 6 punten verwerkt,
niet opnieuw gereviewd).

- Geen zijwaarts scrollen, klikdoelen 44 px, axe schoon.
- Veldnamen, typen, verplicht en keuzewaarden per formulier gelijk aan ervoor;
  `actions.ts` en `src/lib/` ongewijzigd.
- Nagespeeld met nagebootste antwoorden: te lange Engelse tekst opent "Engels";
  beoordeling beantwoorden en verbergen, gelukt en mislukt.
- Hoogte op 360 px, voor en na: Voorbeeldmails 11105 → 2631, Kortingen 2947 →
  1217, Productteksten 15945 → 13398, formulier 1883 → 1449, Beoordelingen 2983
  → 2643, Statistieken 3582 → 2317, Logboek 8215 → 6975, Beheerders 2031 → 1465.
  Facturen en Mijn account gelijk. De laatste kleine wijzigingen aan
  Beoordelingen en het productformulier zijn hierin niet verrekend.

Niet gezien: een lopende actie met "kleiner door de ondergrens", een beoordeling
die na succes uit de lijst verdwijnt, een laadfout bij Facturen, Mijn account met
een echt account, een echte telefoon.
