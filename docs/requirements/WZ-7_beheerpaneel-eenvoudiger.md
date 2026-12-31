# WZ-7 — Beheerpaneel eenvoudiger en goed op elk scherm

Plan volgens `docs/WERKWIJZE.md`. De spec per pagina, met maten en exacte
teksten, staat in `WZ-7_ux.md`; dit plan herhaalt die niet. Bij verschil gaat
dit plan voor.

## Briefing

**Doel:** de eigenaar, die niet technisch is, vindt en doet alles in het
beheerpaneel zonder uitleg, op telefoon, tablet en computer.

**Eisen (gebruiker, 2026-12-31):**

- iedere pagina van het paneel analyseren en verbeteren;
- makkelijker, niet complex, voor een niet-technische eigenaar;
- goed werkend op telefoon, tablet en pc/laptop;
- geen functionaliteit veranderen: het gaat om gebruiksvriendelijkheid en
  responsiviteit.

**Aannames:** teksten, menu-indeling en volgorde mogen veranderen; "perfect" is
geen zijwaarts scrollen vanaf 320 px, klikdoelen van 44 px en WCAG 2.2 AA.

**Niet in scope:** rechten, server-acties, statusovergangen, berekeningen,
queries, database, adressen, donker thema (D-33), nieuwe functies
(`WZ-7_ux.md` § Buiten scope).

**Route:** zwaar (beheer is een risicogebied).

## Acceptatiecriteria

AC-1 tot en met AC-13 uit `WZ-7_ux.md` § Acceptatiecriteria, met deze
aanpassingen:

- AC-3 geldt op elke pagina uit het menu.
- AC-8 geldt voor alle vier de inkoopgevallen uit correctie 1.
- AC-9 verbiedt ook `admin:<cijfers>`.
- AC-11: per formulier zijn de veldnamen en waarden gelijk; `actions.ts`,
  `src/lib/**` en route handlers zijn ongewijzigd.

En:

| # | Criterium | Hoe gecontroleerd |
|---|---|---|
| AC-14 | Alle checks groen | `node .claude/scripts/check.mjs` (niet `pnpm build`: die migreert) |
| AC-16 | Na "Pakket ontvangen" staan de volgende knoppen er zonder verversen | componenttest of code-review; versturen alleen met toestemming |
| AC-17 | Een retour verstuurt niets vóór "Ja, betaal … terug": klik, Enter en Enter vasthouden | browserscript met geblokkeerde POSTs |
| AC-15 | Alles wat nu op een pagina staat, is er na de wijziging nog, zichtbaar of achter een uitklapper | vergelijking per pagina door de Reviewer |

## Analyse

Gemeten door de UX-designer op 320, 360, 768 en 1280 px. De vijf belangrijkste:

1. Het menu neemt op een telefoon 283 px in (38 %), links zijn 24 px hoog, de
   huidige pagina is niet gemarkeerd.
2. Prijzen, Productteksten en Facturen scrollen zijwaarts.
3. Lukt een inkoop niet, dan staat de reden ongeveer 1800 px onder de knoppen.
4. Een open retour staat ruim drie schermen naar beneden op de bestelpagina.
5. "Vraagt aandacht" valt op de telefoon buiten het eerste scherm.

## Raakt (invarianten en regels)

- Geld: alleen weergave. Bedragen, bevestigingen en redenvelden blijven gelijk.
- Autorisatie: `requirePage` en `requireAction` blijven ongewijzigd; het menu
  verbergt alleen, zoals nu.
- D-07 (rollen, lokale doorgang), D-28 (WCAG), D-33 (beheer blijft licht).
- `.claude/rules/frontend.md`, `docs/BEHEER.md`, `docs/BRAND.md`.

## Besluit en afgewezen opties

- **Eén set gedeelde onderdelen** (`src/components/admin/ui.tsx`) in plaats van
  per pagina losse klassen. Afgewezen: een UI-kit (verboden zonder vraag).
- **Een menulijst, twee weergaven:** zijbalk vanaf 1024 px, daaronder een knop.
  Afgewezen: de lijst twee keer in de HTML.
- **Meldingen over fouten en geld nooit in een uitklapper.** Alleen naslag
  (geschiedenis, technische details) klapt in.

## Correcties op de spec (planreview, 2026-12-31)

Deze punten gaan vóór `WZ-7_ux.md`. De Reviewer vond ze; de lead heeft ze
overgenomen.

**Bestelpagina**

1. Boven de knoppen één melding per inkoopgeval, met de bestaande teksten uit
   `attention.*` (melding plus `…Action`): weigert nog (`purchaseFailing`, met
   `until` = `firstFailedAt` + `RETRY_FOR_MS`), na 24 uur (`purchaseGaveUp`),
   meer dan 10 % duurder (`purchaseBlocked`), antwoord onbekend
   (`purchaseUnknown`). Staat inkopen uit, dan `order.purchaseFailingOff` in
   plaats van "wordt opnieuw geprobeerd". `order.purchaseFailingNotice` vervalt.
2. `provider` is niet altijd Mollie. Inkoopgebeurtenissen: "BigBuy".
   Bestelgeschiedenis: bij verzonden en afgeleverd "BigBuy", anders "Mollie".
   Logboek: "Mollie of BigBuy". `system`: "de winkel (automatisch)".
3. `admin` en `admin:<cijfers>` worden "beheerder" waar geen naam geladen is;
   geen extra query. De export `auditChange` blijft bestaan (test).
4. Zichtbaar in het blok Inkoop: status, fout, nummer bij BigBuy, gerekend en
   werkelijk bedrag, prijsverschil met wie het goedkeurde, volgende poging en
   "wacht: staat uit". Ingeklapt: ons nummer, aantal pogingen, gebeurtenissen.
5. `order.purchaseNotYet` en `order.invoiceNone` hangen af van de status.
   Geannuleerd (nieuwe sleutels `purchaseNone`, `invoiceNoneCancelled`): "Er is
   niets ingekocht." en "Er is geen factuur." Anders: "Nog niet ingekocht. Dat
   gebeurt na de betaling, zodra de klant niet meer kan annuleren." en "Nog geen
   factuur. Die komt na de betaling, zodra de klant niet meer kan annuleren."
6. De kolommen gaan van `lg:` naar `xl:`, omdat de zijbalk ruimte neemt.
   Beheerders en Statistieken nalopen op hetzelfde.
7. `order.paidVsTotal` gebruikt `options.cancel.refund`, zonder eigen optelling;
   `hold.todo` blijft staan.

**Retouren**

8. "Wat doe je bij BigBuy?" staat bij een open retour zichtbaar onder de
   knoppen; alleen bij een afgeronde retour ingeklapt.
9. Na "Pakket ontvangen" verschijnen de melding én de volgende knoppen. Nu is
   daarvoor een verversing nodig.
10. De sectie Retouren staat bovenaan bij `REQUESTED`, `RECEIVED` en `REFUNDING`.

**Meldingen na een handeling**

11. "Gelukt" moet zichtbaar blijven, ook als de knoppen door het verversen
    verdwijnen: bewaar de laatste uitkomst in een clientcomponent boven de
    voorwaardelijke knoppen. Lukt dat niet zonder `actions.ts` te wijzigen, dan
    meldt de Engineer dat en bouwt hij er niets omheen.

**Teksten**

12. De intro's blijven staan zoals ze zijn, ook die van Prijzen: ze zijn al
    gewone taal. De regel "hoogstens 2 zinnen, rest in Uitleg" vervalt, met
    twee uitzonderingen:
    - `promotions.intro`: "Een actie geeft korting op een categorie, een
      subcategorie of één artikel. Twee acties op één artikel stapelen niet: de
      hoogste wint." In "Uitleg" (`promotions.introMore`): "De ondergrens kan een
      actie per artikel kleiner maken; dat staat hieronder bij de actie. Een
      kortingscode geldt over de bestelling; ook die staat op deze pagina."
    - `texts.fieldHint`: "Twee tot vier zinnen. Hoogstens {max} tekens." In
      "Uitleg" (`texts.fieldHintMore`): "Schrijf wat het is, voor wie, en waarom
      je het zou kiezen. Gewone tekst; een witregel begint een nieuwe alinea.
      Leeg: geen inleiding." `texts.nameHint` blijft helemaal zichtbaar.
13. `account.title` wordt "Mijn account".

**Onderdelen**

14. `Button` krijgt ook `petrol` (de secundaire knop uit BRAND), voor
    "Controleren" en "Opslaan" waar die nu petrol zijn.
15. Paginatitels zijn overal `text-h2` (BRAND: het beheer).
16. Zijbalk: `lg:sticky lg:top-0 lg:max-h-dvh lg:overflow-y-auto`. Het
    menu-icoon komt in `src/components/icons.tsx`.
17. "Engels" klapt open op basis van de beginwaarden, en als een Engels veld te
    lang is; nooit dicht tijdens het typen.
18. Informatieve meldingen op het overzicht staan buiten het blok dat alleen met
    recht op bestellingen zichtbaar is.
19. Productteksten op de telefoon toont ook de stand "eigen naam".
20. "Nog niet beantwoord": score van hoogstens 2, zichtbaar, zonder antwoord
    (dezelfde grens als `src/lib/reviews/index.ts`).
21. Contrast van `danger` en `muted` op `warning-soft` narekenen en in BRAND
    zetten.

**Weggelaten, want geen winst voor de eigenaar:** ankerpillen op Kortingen,
paginering boven het logboek, "Wijzigen" inklappen bij Beheerders, de klikbare
hele bestelregel en de oker balk bij Beoordelingen.

## Keuzes van de gebruiker (2026-12-31, GATE 1)

1. Menu op telefoon en tablet: een knop "Menu". Verworpen: vaste balk onderaan.
2. Technische namen in waarschuwingen: als laatste zin "Voor je bouwer: …".
   Verworpen: helemaal weg.
3. Facturen en bezoek op het overzicht: onderaan laten staan. Verworpen: weghalen.

## Implementatieplan

Branch `feature/wz-7-beheerpaneel`, gestapeld op `fix/hold-stopt-inkoop` en
`fix/retour-bevestiging` (raken dezelfde bestanden; die PR's gaan eerst). Stappen 1 tot en met 7 uit
`WZ-7_ux.md` § Bouwvolgorde, in die volgorde; de teksten (stap 8) gaan mee met
het scherm waar ze horen. Twee PR's:

- **PR 1**, stap 1 tot en met 5: menu, zijwaarts scrollen, gedeelde onderdelen,
  overzicht, bestellingen, retouren.
- **PR 2**, stap 6 en 7: de overige schermen.

 Nieuwe
bestanden: `src/components/admin/nav.ts`, `AdminNav.tsx` en `ui.tsx`, plus een
unit-test voor `navGroups`. Teksten in `messages/beheer/nl.json`. Daarna
`docs/BEHEER.md` bijwerken (menu, volgorde, § Op een telefoon).

## Componenten en routes

```mermaid
graph TD
  layout[src/app/beheer/layout.tsx] --> nav[AdminNav]
  nav --> groups[nav.ts navGroups]
  groups --> can[permissions.ts can]
  pages[src/app/beheer/**/page.tsx] --> ui[ui.tsx]
  forms[src/components/admin/*Form, *Actions] --> ui
```

## Risico's en rollback

| Risico | Maatregel |
|---|---|
| Een verplicht veld in een dichte uitklapper blokkeert versturen | AC-13 |
| Een formulier stuurt andere velden mee | AC-11: `name`-attributen vóór en na vergelijken |
| Een waarschuwing raakt uit beeld | AC-12 en AC-15 |

Geen migratie en geen gegevenswijziging: terugdraaien is de commit terugdraaien.

## Testaanpak

- Unit: `navGroups` per rol.
- Baseline en na-meting: hetzelfde Playwright-script tegen de lokale
  dev-server, alleen GET en openklappen, op 320, 360, 768, 1024 en 1280 px.
- Geen formulieren versturen (de dev-omgeving heeft testsleutels van Mollie en
  BigBuy). Acties zijn gedekt doordat `actions.ts` en `src/lib/` niet wijzigen.
- Handmatig door de gebruiker: op een echte telefoon, na de uitrol.

## Buiten deze story gevonden

- Inkopen ondanks een hold: opgelost in `fix/hold-stopt-inkoop`. De regel
  "Volgende poging" op de bestelpagina is daar al verborgen bij een hold; laat
  dat zo.
- Een retour betaalde terug zonder bevestiging: opgelost in
  `fix/retour-bevestiging`. De `key`s, `onSubmit`, `onKeyDown` en de focus in
  `ReturnActions.tsx` horen bij die fix en blijven bij het verbouwen staan.
- Een inkooporder die op `SUBMITTING` blijft staan na een crash is nergens te
  zien (gelezen in de code). Aparte fix.
- Weigert Mollie een terugbetaling, dan zegt het paneel toch "Gedaan. De
  terugbetaling is naar Mollie verstuurd" (`send` in
  `src/lib/admin/order-actions.ts`, `refundReturn` in `src/lib/returns/index.ts`;
  gelezen in de code). De mislukking staat wel in "Vraagt aandacht" en in een
  mail. Aparte fix, eerst.
- Geeft BigBuy geen antwoord na een eerdere weigering, dan zegt het overzicht
  "wordt opnieuw geprobeerd" (`attentionItems` toetst `first_failed_at` vóór
  `UNKNOWN`; gelezen in de code). Aparte fix.
- Herstelcodes na een uitnodiging of het opzetten: Next tekent de pagina
  opnieuw en toont "ongeldig" in plaats van de codes (gelezen in de code, niet
  nagespeeld). Nieuwe codes maken kan via "Mijn account". Aparte fix.
- Een ontbrekende creditnota bij een retour staat alleen op het overzicht, niet
  op de bestelpagina: `order.invoices` kent de retour niet.

## Status gates

- [x] GATE 1 plan (gebruiker, 2026-12-31)
- [x] GATE 2 testresultaat deel 1 (gebruiker, 2026-12-31)
- [x] GATE 3 commit en push deel 1 (gebruiker, 2026-12-31); deel 2 volgt
- [ ] GATE 4 uitrol (gebruiker) en live gecontroleerd
