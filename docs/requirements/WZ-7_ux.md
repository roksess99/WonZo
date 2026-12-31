# WZ-7 — Beheerpaneel eenvoudiger en goed op telefoon, tablet en computer (UX)

Audit en ontwerpspec. **De correcties in `WZ-7_beheerpaneel-eenvoudiger.md` gaan voor.** Alleen indeling, teksten, componenten en stijl. Server-acties,
rechten, statussen, berekeningen, queries, URL-paden en formuliervelden
(`name` en betekenis) veranderen niet. Alleen Nederlands, licht thema, geen
nieuwe dependency of kleur.

Gemeten op 2026-12-31 op `localhost:3000/beheer` (dev-server, lokale doorgang,
rol eigenaar) met Playwright/Chromium op 320, 360, 768 en 1280 px. Alleen GET en
lokaal openklappen; niets verstuurd. Wat uit de code is afgeleid staat als
*(code)*.

## Doel en gebruiker

Eén eigenaar, niet technisch, kijkt eerst op de telefoon na een melding. Hij
moet binnen één scherm zien **wat hij moet doen**, en daar met één tik komen.
Minimaal op een telefoon: bestelling bekijken, zien of de inkoop lukte, retour
afhandelen (`docs/BEHEER.md` § Op een telefoon).

## User flow

```mermaid
flowchart LR
  M[Melding op telefoon] --> O[Overzicht]
  O --> R[Rode waarschuwing]
  O --> A[Vraagt aandacht]
  A -->|bestelling| B[Bestelling: probleem en knoppen bovenaan]
  A -->|retour| T[Bestelling: retour bovenaan]
  B --> C[Bevestigen met bedrag en reden]
  T --> C
  C --> S[Melding: gedaan]
  O --> Menu --> Scherm[Ander scherm]
```

## Gemeten kern

| Meting | 320 / 360 | 768 | 1280 |
|---|---|---|---|
| Hoogte kop met menu | 283 px (38 % van 740 px) | 183 px | 143 px |
| Hoogte menulinks | 24 px (eis 44) | 24 px | 24 px |
| Zijwaarts scrollen | Facturen 381 px, Prijzen 552 px, Productteksten 512 px | geen | geen |
| Overzicht: begin "Vraagt aandacht" | 1027 px (tweede scherm) | — | — |
| Bestelling: begin "Retouren" | 2146–2410 px (ruim 3 schermen) | — | — |
| Mailpagina | 11 300 px hoog, 13 iframes | 10 400 | 10 300 |

Verder: geen huidige pagina in het menu (`aria-current` ontbreekt), geen
skip-link terwijl `main#inhoud` bestaat *(code)*, na het openen van een
bevestiging staat de focus op `body` (gemeten bij Retouren), links in lijsten en
tabbladen zijn 20–24 px hoog, velden met `py-2` zijn 41–42 px.

## Wireframes per breakpoint

Eén menu, drie weergaven. Zijbalk vanaf `lg` (1024 px); daaronder een knop.

Telefoon (320–639):

```text
┌──────────────────────────────┐
│ WonZo beheer       [≡ Menu]  │  56 px
├──────────────────────────────┤
│ Overzicht                    │  h1: text-h2 op telefoon
│ ▌! 4 retouren wachten        │  rood
│ │  [Naar retouren]           │
│ Vraagt aandacht (7)          │  ← in het eerste scherm
│ ┌──────────────────────────┐ │
│ │ WZ-…19 staat stil        │ │
│ │ wat er moet gebeuren     │ │
│ │ [ Bekijk WZ-…19        ] │ │  volle breedte, 44 px
│ └──────────────────────────┘ │
└──────────────────────────────┘
Menu open (onder de balk, duwt de inhoud omlaag):
  Overzicht
  VERKOOP      Bestellingen · Retouren · Facturen
  WINKEL       Prijzen · Kortingen · Productteksten · Beoordelingen
  CIJFERS      Statistieken · Logboek
  INSTELLINGEN Beheerders · Voorbeeldmails · Mijn account · Uitloggen
  (één regel per link, 44 px)
```

Tablet (640–1023): dezelfde balk en knop; het geopende menu in 2 kolommen
(`sm:grid-cols-2`), 3 kolommen vanaf 768. Inhoud op volle breedte; tabellen als
tabel.

Computer (≥1024):

```text
┌────────────┬──────────────────────────────────────┐
│ WonZo      │ Overzicht                            │
│ ■Overzicht │ [waarschuwingen]                     │
│ VERKOOP    │ [vraagt aandacht]                    │
│  Bestel…   │ [bestellingen][betaald][tegoed]      │
│ WINKEL …   │                                      │
│ (15rem)    │ (main: max-w-5xl)                    │
└────────────┴──────────────────────────────────────┘
```

## Menu-ontwerp

| Groep | Link (tekst) | Pad | Recht |
|---|---|---|---|
| — | Overzicht | `/beheer` | iedereen |
| Verkoop | Bestellingen | `/bestellingen` | bestellingen |
| Verkoop | Retouren | `/retouren` | retouren |
| Verkoop | Facturen | `/facturen` | facturen |
| Winkel | Prijzen | `/prijzen` | prijzen |
| Winkel | Kortingen | `/kortingen` | kortingen |
| Winkel | Productteksten | `/productteksten` | productteksten |
| Winkel | Beoordelingen | `/beoordelingen` | beoordelingen |
| Cijfers | Statistieken | `/statistieken` | statistieken |
| Cijfers | Logboek | `/logboek` | logboek |
| Instellingen | Beheerders | `/beheerders` | beheerders |
| Instellingen | Voorbeeldmails | `/mail` | bestellingen |
| Instellingen | Mijn account | `/account` | iedereen |
| Instellingen | Uitloggen (formulier, bestaand) | — | niet bij lokale doorgang |

Een groep zonder zichtbare link verdwijnt, met kop. Boekhouder: Overzicht,
Facturen, Mijn account. Marketing: Overzicht, Kortingen, Beoordelingen,
Statistieken, Mijn account.

Bouw:
- `src/components/admin/nav.ts`: pure functie `navGroups(role)` (unit-testbaar, gebruikt `can`).
- `src/components/admin/AdminNav.tsx` (client, `usePathname`): `aria-current="page"` op de exacte pagina of het voorvoegsel (`/bestellingen/12` markeert Bestellingen; `/beheer` alleen exact).
- Huidige link: `bg-petrol text-on-petrol rounded-md font-bold`; andere: `hover:bg-background`. Elke link `flex min-h-11 items-center px-3`.
- Knop "Menu" (`lg:hidden`, `min-h-11`, `aria-expanded`, `aria-controls`); eigen inline lijnicoon, `CloseIcon` als open. Sluit bij kiezen van een link en met Esc (focus terug op de knop). Geen overlay, geen focus-trap nodig.
- Groepskop: `text-label uppercase text-muted px-3 pt-4`.
- De lijst staat één keer in de HTML: dicht = `hidden lg:block`.
- Eerste focusbare element: "Naar de inhoud" (`sr-only focus:not-sr-only`) naar `#inhoud`.
- De balk "Lokale toegang…" blijft; de naam verhuist naar "Mijn account".

## Componenten (hergebruik / nieuw) en tokens

Nieuw, in `src/components/admin/ui.tsx`. Doel: de herhaalde klasreeksen
(kaart, h1, knoppen, tabs, foutmelding, paginering) op één plek; netto minder
code.

| Onderdeel | Vorm |
|---|---|
| `PageHeader` | optioneel `back`; h1 `text-h2 sm:text-h1 font-display font-bold break-words`; `intro` `text-muted max-w-prose`, hoogstens 2 zinnen; langere uitleg in `<details>` "Uitleg" |
| `Card` | `section rounded-md bg-surface ring-1 ring-line p-4 sm:p-6 flex flex-col gap-3`, h2 `text-h2 font-display` |
| `Button` | `primary` (accent, hoogstens één per scherm) · `secondary` (`bg-surface ring-1 ring-border`) · `danger` (opent iets gevaarlijks: als secondary met `text-danger`) · `dangerSolid` (bevestigt geld of verwijderen: `bg-danger text-on-petrol`) · `link`. Altijd `min-h-11 px-4 rounded-md`; op telefoon in formulieren en kaarten `w-full sm:w-auto`. Vervangt ook `auth/fields.tsx`-constanten |
| `TextField` | bestaande `Field` uit `auth/fields.tsx`, ook voor de andere formulieren; `min-h-11`, `text-body` (16 px, geen iOS-zoom), `w-full` (korte getallen `max-w-40`) |
| `Tabs` | links als pil (zoals Bestellingen nu), `min-h-11`, `aria-current="page"`; voor Bestellingen, Retouren, Beoordelingen, Statistieken, Mail |
| `StatusBadge` | `rounded-sm px-2 py-0.5 text-label` met icoon **en** woord. Tonen: neutraal (`bg-background ring-1 ring-line`, `InfoIcon`), goed (`bg-success-soft text-success`, `CheckIcon`), let op (`bg-warning-soft text-warning`, `AlertIcon`), fout (`bg-danger-soft text-danger`, `AlertIcon`) |
| `Notice` | bestaande stijl van `HealthAlerts` (linkerbalk + icoon), ook voor `loadError`, "geen toegang" en succes. Fout: `role="alert"`; anders `role="status"` |
| `EmptyState` | `text-muted` zin, plus één link als er iets te doen is |
| `Pagination` | "Vorige" / "Pagina x van y" / "Volgende", links `min-h-11` |
| Tabel → blok | Eén patroon (dat van `OrderTable`): onder `md` elke rij een blok met label vóór elk cijfer (`<span class="md:hidden">Label: </span>`), geen `min-w-*`, geen `overflow-x-auto`. Waar `display` van tabelelementen verandert: `role="table/row/cell"` zetten (Safari verliest anders de tabelbetekenis). Invoervelden nooit dubbel renderen |

Toon per status: betaald, afgeleverd, afgerond, terugbetaald = goed; wacht op
betaling, klaar voor inkoop, ingekocht, verzonden, aangemeld, ontvangen =
neutraal; betaling mislukt, geweigerd, mislukt, "staat stil" = fout; antwoord of
uitkomst onbekend, deels geleverd = let op; geannuleerd, verlopen = neutraal.

Bevestigingen: bij openen krijgt de bevestigingstekst (`tabIndex={-1}`) de
focus; bij "Toch niet" gaat de focus terug naar de openknop. Teksten, bedragen,
redenveld en tweestapsflow blijven zoals ze zijn en staan nooit ingeklapt.
Openknop en bevestiging op telefoon volle breedte, "Toch niet" eronder.

## Per pagina

Ernst: **B** blokkerend, **M** belangrijk, **S** suggestie. Elke pagina krijgt
daarnaast menu, `PageHeader` en 44 px-doelen.

### Layout en menu
- **B** 12 links in 4 rijen, 283 px, 24 px hoog, geen huidige pagina, geen skip-link. → Menu-ontwerp hierboven.

### Overzicht (`page.tsx`)
Komt om: zien wat er moet gebeuren. Goed: elke aandachtsregel zegt wat te doen; rode meldingen staan boven.
- **M** Vier meldingen (waarvan drie informatief) duwen "Vraagt aandacht" naar 1027 px. → Volgorde: h1, rode meldingen, Vraagt aandacht, informatieve meldingen (zichtbaar, niet ingeklapt), tegels, laatste bestellingen, beoordelingen, facturen, bezoek. `HealthAlerts` wordt twee keer getoond met een filter op `tone`; de gegevens blijven gelijk.
- **M** *(code)* Een retour met verlopen termijn staat in de lijst als "Uiterlijk terugbetalen: 24 okt", op de retourkaart als "Termijn … verlopen". → `AttentionList` krijgt `now` en gebruikt `returns.refundByLate` met `text-danger`.
- **M** "Bekijk" is 24 px en bij lange teksten moeilijk te vinden. → Onder `sm` een knop op volle breedte: "Bekijk {reference}". Retourregels linken naar `/beheer/bestellingen/{id}#returns`.
- **S** Kop "Vraagt aandacht ({count})".
- **S** Bestellingen-tegel: vier links in `grid-cols-2`, elk een vlak van 44 px+ met groot getal en woord eronder.
- **S** Rode retourmelding: link "Naar retouren" (alleen met recht `retouren`).

### Bestellingen (lijst)
Komt om: de werkvoorraad, of een klant opzoeken. Goed: rijen lezen al als blok op de telefoon, geen zijwaarts scrollen, zoeken houdt zijn waarde. Laten.
- **S** Tabs en kop in kleine letters ("te doen"). → "Te doen", "Wacht op betaling", "Onderweg", "Afgerond".
- **S** Status als `StatusBadge`; op telefoon rij 1 nummer + bedrag, rij 2 klant + datum, rij 3 status + BigBuy. Het hele blok klikbaar via een uitgerekte link op het nummer.
- **S** "Zoek" is oranje terwijl zoeken niet de hoofdactie is → `secondary`; de `mb-7`-uitlijning vervalt (hint boven de rij).

### Bestelling (`bestellingen/[id]`)
Komt om: is de inkoop gelukt, en zo niet, wat kies ik. Goed: keuzes staan bovenaan; bevestigingen noemen het exacte bedrag; adres in één blok; kolommen vallen weg.
- **B** *(gezien bij 00021)* Inkoop lukt niet ("not enough balance"), maar boven staat alleen "Wat wil je doen? — Annuleren en terugbetalen", zonder uitleg en zonder rode balk. De fout staat 1800 px lager. → `Notice` (let op) boven de knoppen als een inkooporder `lastError` heeft, status `DRAFT` of `REJECTED`, niet `gaveUpAt` of geblokkeerd. Tekst: `order.purchaseFailingNotice`, of `order.purchaseFailingOff` als inkopen uit staat. Alleen al geladen gegevens.
- **B** Retouren staan op 2146–2410 px. → Met een open retour (`REQUESTED`/`RECEIVED`) komt de sectie Retouren (`id="returns"` op de h2 blijft) direct onder het actieblok; anders op de huidige plek.
- **M** Geschiedenis toont "door customer / system / provider" *(gezien)*; ook `requestedBy` en `priceAcceptedBy` gaan rauw door *(code)*. → Overal door `auditActor`.
- **M** Bij 00019 (bedrag wijkt af): tweemaal bijna dezelfde zin, en kop zegt "Wacht op betaling · mag betaald worden tot" terwijl er geld binnen is. → Actieblok: reden vet, dan `actions.heldUnpaid`, dan de regel `order.paidVsTotal` (beide bedragen bestaan al). De regel `notPaidUntil` niet tonen als `heldUnpaid`.
- **M** "Annuleren en terugbetalen" ziet eruit als een gewone knop. → `danger`; alle gevaarlijke knoppen onderaan de rij, met `mt-2` los van de gewone.
- **S** Volgorde telefoon: kop, probleem en knoppen, (open retour), inkoop bij BigBuy, artikelen, adres, betalingen, factuur, pakketten. Geschiedenis en Logboek samen onderaan in `<details>` "Geschiedenis en logboek".
- **S** Binnen "Inkoop": bovenaan `StatusBadge` + eventuele fout of prijsverschil (altijd zichtbaar); referenties, pogingen en de gebeurtenissenlijst in `<details>` "Details van de inkoop".
- **S** Tabbladtitel is "Bestellingen 20" (databasenummer, niet het ordernummer). → `order.pageTitle`.
- **S** Adres als telefoonlink en maillink (`tel:`, `mailto:`), 44 px.

### Retouren
Komt om: pakket binnen → beoordelen → terugbetalen. Goed: stappen, wettelijke termijn, controle vóór terugbetalen. Laten.
- **M** *(code/gezien)* Elke kaart heeft veel tekst vóór de knoppen. → Volgorde per kaart: nummer + `StatusBadge` + ordernummer; termijn (zichtbaar, rood/oker); artikelen en opmerking klant; "Maximaal terug"; knoppen; daaronder `<details>` "Wat doe je bij BigBuy?" (`rm.supplier.*`, volledig). Elke retour een eigen `Card` met rode linkerbalk als de termijn verlopen is.
- **M** Tabs "Open/Afgerond" 24 px → `Tabs`.
- **M** Focus verdwijnt bij openen bevestiging → zie Bevestigingen.
- **S** "Controleer" → "Bedrag controleren".

### Facturen
Komt om: een factuur vinden; boekhouder: btw per maand. Goed: lijst als blok, zoeken met POST.
- **B** Btw-tabel loopt uit beeld (381 px op 320 en 360). → Onder `sm` per maand een blok: maand als link, "Documenten", "Omzet excl. btw ({tarief})", "Btw". Bedragen rechts in een `dl`.
- **S** Volgorde: zoeken, facturen van de maand, btw per maand, voorbeeld-PDF's onderaan. Maandlinks 44 px; de gekozen maand als pil.

### Voorbeeldmails (`mail`)
Komt om: zien hoe een mail eruitziet (zelden).
- **M** 13 iframes onder elkaar, 11 000 px. → Elke mail een `<details>` met als `<summary>` (44 px) de naam en het onderwerp; de eerste open. Iframe `h-[28rem] sm:h-[36rem]`. De voorbeeldkeuze blijft (`Tabs`).
- **S** Tekstversie: `break-all` op de `<pre>` (nu 363 px in 240 px).

### Prijzen
Komt om: marge instellen. Goed: Controleren → oud → nieuw met echte artikelen → opslaan. Niet aan de flow komen.
- **B** Het hele scherm is 552 px breed op een telefoon; uitleg valt buiten de kaart. → Onder `md` per subcategorie een blok: label (naam) en aantal artikelen, veld "Opslag (%)" op volle breedte, "Ruimte voor korting: …". `fieldset` krijgt `min-w-0` (oorzaak van het oprekken). Ondergrenstabel zonder `min-w`.
- **S** Controleren/opslaan-blok: na "Controleren" focus en scroll naar "Klopt dit?" (staat onder 12 velden).
- **S** Intro: "Verkoopprijs = inkoopprijs + jouw opslag + btw." Rest in "Uitleg".

### Kortingen
Komt om: een actie of code starten of stoppen, zien wat loopt.
- **M** Twee lange formulieren staan altijd open, de lopende acties staan ertussen; 3300 px. "Kortingscodes" lijkt een tweede paginatitel. → Bovenaan twee ankerlinks als pil ("Acties", "Kortingscodes"). Per deel: eerst "Lopend en gepland", dan `<details>` "Nieuwe actie maken" / "Nieuwe code maken" (summary als `secondary`-knop), dan `<details>` "Afgelopen (n)". `id="acties"`, `id="codes"`. Koppen h2 en h3.
- **M** Kaarten: waarschuwingen "kleiner door de ondergrens" en "geen ruimte" blijven zichtbaar; "Aangemaakt/Gestopt" klein.
- **S** Velden 41–42 px → 44.

### Productteksten
Komt om: een artikel zoeken en een naam of inleiding schrijven.
- **B** Tabel 512 px in 288–328 px: "Schrijven" valt buiten beeld. → Onder `md` per artikel een blok: naam, artikelnummer, stand als `StatusBadge` ("Inleiding: nog geen" / "NL · EN"), knop "Schrijven". `min-w-[32rem]` en `overflow-x-auto` weg.
- **M** 100 rijen, 8200 px. → Zoekvak bovenaan op volle breedte; regel `texts.results` direct eronder.
- **M** Formulier: hulptekst van 7 regels per veld, twee keer. → Kort onder het veld: teller en één zin; de rest in "Uitleg". De waarschuwing over het nieuwe adres en de naam van BigBuy blijven zichtbaar. Engels in `<details>` "Engels" als beide Engelse velden leeg zijn (velden blijven in het formulier, dus worden meegestuurd); anders open.
- **S** h1 met lange productnaam neemt 4 regels. → h1 "Naam en inleiding", naam eronder als `text-h2`.

### Beoordelingen
Komt om: een lage score beantwoorden.
- **M** De knop heet "Antwoord van WonZo" (kop hergebruikt als knoptekst). → "Antwoorden", of "Antwoord aanpassen" als er al een is.
- **S** Per beoordeling een blok; lage score zonder antwoord krijgt een oker linkerbalk plus `StatusBadge` "Nog niet beantwoord". Knoppen naast elkaar (`flex-row`, elk `flex-1` op telefoon). Tabs als `Tabs`.

### Statistieken
Komt om: kijken (geen handeling). Goed: tabellen passen op 320 px. Verder met rust.
- **S** "Per dag" (30–90 rijen) in `<details>`; periodes als `Tabs`; lege paginanaam `/` tonen als "/ (startpagina)".

### Logboek
Komt om: nazoeken wie wat deed. Goed: al blokken op de telefoon.
- **M** Regels vol techniek: `refundId: a6a09487-…`, `method: totp`, `status: PUBLISHED → HIDDEN` *(gezien)*. → Actie, reden en object blijven zichtbaar; de veldwijzigingen in `<details>` "Details".
- **S** Ordernummerlinks 44 px; `Pagination` ook boven de lijst.

### Beheerders
Komt om: zelden; iemand uitnodigen of uitschakelen. Goed: elke wijziging vraagt bevestiging. Past op 320 px.
- **S** Per persoon: naam + `StatusBadge`, rol, mail; acties in `<details>` "Wijzigen". "Iemand uitnodigen" ook in `<details>`. `select` 44 px.

### Mijn account
*(code; lokaal is er geen account)* Past. `Card` en `Button`; op telefoon knoppen volle breedte. Verder laten.

### Inloggen, opzetten, uitnodiging
Gezien: inloggen en ongeldige uitnodiging passen op 320 px; de formulieren zijn goed (labels, gekoppelde fouten, `autocomplete`). Opzetten is 404 (er is al een eigenaar). Het menu erboven komt alleen door de lokale doorgang. Alleen: `Field` al gebruikt, knop volle breedte onder `sm`, herstelcodes in 1 kolom onder 360 px *(code)*. Verder laten.

### Niet gevonden
Met rust laten: bewust kaal (een vreemde mag niets leren).

## Staten en microcopy

Staten per scherm: **leeg** = `EmptyState` (bestaande teksten), **fout** = `Notice`
fout met `loadError`, **bezig** = knop met "Bezig…" en `aria-disabled`,
**gelukt** = `Notice` goed met de bestaande tekst, **laden** = geen nieuw
skelet (pagina's renderen op de server). Een mislukt formulier houdt zijn
waarden (bestaat al; niet breken).

Alles in `messages/beheer/nl.json`. `mail.*` niet wijzigen.

### Woordenlijst (bestaande sleutels)

| Sleutel | Nieuwe tekst |
|---|---|
| `nav.mail` | Voorbeeldmails |
| `nav.account` | Mijn account |
| `mailPreview.title` | Voorbeeldmails |
| `groups.te-doen` / `wacht-op-betaling` / `onderweg` / `afgerond` | Te doen / Wacht op betaling / Onderweg / Afgerond (controleer `dashboard.groupCount`) |
| `audit.actors.system` / `provider` / `reconciliation` | de winkel (automatisch) / Mollie / automatische controle |
| `dashboard.loadError` | Dit kon niet geladen worden. Ververs de pagina. Blijft het zo, geef het door aan je bouwer (serverlog, migratie). |
| `health.mollieNoKeyText` | Klanten zien op de afrekenpagina dat bestellen nog niet kan. Voor je bouwer: MOLLIE_API_KEY ontbreekt. |
| `health.mollieBadConfigText` | De sleutel is niet van Mollie, of het is een echte sleutel op een testomgeving. Voor je bouwer: MOLLIE_API_KEY. |
| `health.orderingOff` | Automatisch inkopen bij BigBuy staat uit. {count} bestellingen wachten. |
| `health.orderingOffOne` | Automatisch inkopen bij BigBuy staat uit. 1 bestelling wacht. |
| `health.orderingOffText` | Zo hoort het tot de livegang: er gaat niets naar BigBuy. Voor je bouwer: live zet je SUPPLIER_ORDERING=live. |
| `health.orderingSandbox` | Inkopen gaat naar de testomgeving van BigBuy: er wordt niet echt besteld. |
| `health.orderingBadConfig` | Inkopen kan niet: de instelling voor inkopen klopt niet. |
| `health.orderingBadConfigText` | Er wordt niets besteld tot dit klopt. Voor je bouwer: SUPPLIER_ORDERING past niet bij het adres van BigBuy ("sandbox" alleen met de sandbox, "live" alleen in productie). |
| `health.mailNotConfigured` | Mail is niet ingesteld: bevestigingen en meldingen wachten. Voor je bouwer: SMTP_HOST ontbreekt. |
| `health.mailBadConfig` | Mail kan niet weg: de mailinstellingen kloppen niet. |
| `health.mailBadConfigText` | Voor je bouwer: SMTP_*, MAIL_FROM (een adres op wonzo.nl) of MAIL_ORDERS_TO (waar meldingen heen gaan). |
| `health.mailHeld` | Op deze computer wordt geen mail verstuurd. Voor je bouwer: MAIL_REDIRECT_TO. |
| `health.mailLoginFailedText` | De mails wachten en gaan later alsnog weg. Controleer het wachtwoord van de mailbox bij Hostinger (SMTP_USER, SMTP_PASSWORD). |
| `order.purchaseWaitingOff` | Wacht: automatisch inkopen staat uit. |
| `actions.errorOrderingOff` | Automatisch inkopen staat uit: de status kan niet worden opgevraagd. |
| `order.colMollie` | Betaalnummer bij Mollie |
| `order.colOffer` | Aanbieding bij BigBuy |
| `order.purchaseReference` | Ons nummer bij BigBuy: {reference} |
| `order.purchaseDearer` | Let op: BigBuy is {difference} duurder dan bij de bestelling gerekend ({percent}%). |
| `order.purchaseCheaper` | BigBuy is {difference} goedkoper dan bij de bestelling gerekend ({percent}%). |
| `order.invoiceNone` | Nog geen factuur. Die wordt gemaakt zodra de klant niet meer kan annuleren en de bestelling naar inkoop gaat. |
| `order.purchaseNotYet` | Nog niet ingekocht. Dat gebeurt vanzelf zodra de klant niet meer kan annuleren. |
| `attention.purchaseBlockedAction` | Meer dan 10% duurder wordt niet vanzelf besteld. Bestel toch, of annuleer en betaal terug. |
| `attention.returnCreditMissingAction` | Er wordt niets geraden (bijvoorbeeld een waardevermindering bij twee btw-tarieven). Neem contact op met je bouwer. |
| `returns.approveCheck` | Bedrag controleren |

Ongewijzigd (juridisch of financieel): alle `actions.*Text` en `*Confirm`,
`returns.*Text`, `promotions.stopText`, `codes.stopText`, `prices.review*`,
`invoices.vatText`, termijnteksten. `holds.CHARGEBACK` en de
status "chargeback" blijven. Foutteksten van BigBuy en de mailserver
blijven letterlijk (ze zijn bewijs).

### Nieuwe sleutels

| Sleutel | Tekst |
|---|---|
| `nav.menu` / `nav.close` | Menu / Sluiten |
| `nav.skip` | Naar de inhoud |
| `nav.groups.sales` / `shop` / `numbers` / `settings` | Verkoop / Winkel / Cijfers / Instellingen |
| `ui.explain` / `ui.details` | Uitleg / Details |
| `dashboard.attentionCount` | Vraagt aandacht ({count}) |
| `dashboard.openOrder` | Bekijk {reference} |
| `dashboard.toReturns` | Naar retouren |
| `order.pageTitle` | Bestelling bekijken |
| `order.paidVsTotal` | Betaald: {paid}. De bestelling is {total}. |
| `order.purchaseFailingNotice` | De inkoop bij BigBuy is nog niet gelukt: {error}. De winkel probeert het vanzelf opnieuw. Is je tegoed bij BigBuy te laag, waardeer het dan op. |
| `order.purchaseFailingOff` | De inkoop bij BigBuy is niet gelukt: {error}. Automatisch inkopen staat nu uit. |
| `order.purchaseDetails` | Details van de inkoop |
| `order.historyAndAudit` | Geschiedenis en logboek |
| `returns.supplierToggle` | Wat doe je bij BigBuy? |
| `promotions.newToggle` / `codes.newToggle` | Nieuwe actie maken / Nieuwe code maken |
| `promotions.endedCount` / `codes.endedCount` | Afgelopen ({count}) / Afgelopen codes ({count}) |
| `reviews.replyButton` / `replyEdit` / `unanswered` | Antwoorden / Antwoord aanpassen / Nog niet beantwoord |
| `admins.manage` | Wijzigen |
| `stats.home` | / (startpagina) |

## Toegankelijkheid: checklist

| Punt | Nu | Na bouw |
|---|---|---|
| Reflow 320 px | niet gehaald (3 pagina's) | AC-1 |
| Doelgrootte 44 px (projecteis; WCAG 24 px) | niet gehaald | AC-2 |
| Huidige pagina, skip-link | ontbreekt | AC-3, AC-5 |
| Focus zichtbaar (globale ring) | in orde | behouden |
| Focusbeheer bij openklappen | focus weg | AC-10 |
| Status met woord en icoon | alleen woord | `StatusBadge` |
| Contrast | alleen bestaande tokenparen (tabel in BRAND, ≥ 4,5:1) | niet opnieuw gemeten |
| Labels en foutkoppeling | grotendeels in orde; reden in `ReturnActions`/`ReviewAdminActions` zonder `aria-describedby` op de fout | koppelen |
| `details/summary` | — | summary 44 px, zichtbaar pijltje |
| 200 % zoom, schermlezer | niet getest | handmatig |
| Beweging | geen animaties | geen toevoegen |

## Acceptatiecriteria (Engineer en Tester)

1. Op 320, 360, 768, 1024 en 1280 px geldt op elke pagina `documentElement.scrollWidth <= clientWidth`, en geen element binnen `main` scrollt zijwaarts (ook mail-`pre` geopend).
2. Elke knop, menulink, tab, `summary`, `select`, tekstveld en zelfstandige lijstlink is minstens 44 px hoog (links midden in een zin uitgezonderd; radio/checkbox via hun label).
3. Precies één menulink heeft `aria-current="page"`; op `/beheer/bestellingen/1` is dat Bestellingen.
4. Onder 1024 px is de kop dicht hoogstens 64 px (lokale balk niet meegeteld); "Menu" meldt `aria-expanded`, Esc sluit en zet de focus terug. Vanaf 1024 px staat de zijbalk er zonder knop.
5. De eerste Tab geeft "Naar de inhoud", die naar `main` springt.
6. `navGroups(role)` geeft voor de drie rollen precies de links uit de menutabel (unit-test); `requirePage`/`requireAction` zijn niet gewijzigd.
7. Op 360×740 begint "Vraagt aandacht" binnen het eerste scherm bij één rode melding; alle meldingen van nu staan er nog.
8. Een bestelling met mislukte inkoop toont de fout boven de actieknoppen; een bestelling met open retour toont de retour binnen twee schermen op 360×740.
9. Nergens in Geschiedenis, Inkoop of Terugbetalingen staat `customer`, `system` of `provider`.
10. Openen van elke bevestiging zet de focus op de bevestigingstekst; annuleren zet hem terug op de openknop.
11. `git diff` raakt geen `actions.ts`, `src/lib/**`, route handlers of `name=`-attributen; elk formulier stuurt dezelfde velden als vóór WZ-7, ook als een deel in `<details>` staat.
12. Geld: elke bevestiging toont nog het exacte bedrag en het redenveld, en geen waarschuwing of foutmelding staat in een dicht `<details>`.
13. Een afgekeurd formulier in een `<details>` blijft open en houdt zijn waarden; een `required` veld in een dicht deel blokkeert nooit onzichtbaar versturen.
14. `node .claude/scripts/check.mjs` groen (niet `pnpm build`: die migreert de database).

Controle van 1–5 en 7–10: een Playwright-script tegen de dev-server (alleen
GET en openklappen). De bestaande e2e-opzet draait zonder database en zonder
beheertoegang en dekt het paneel dus niet.

## Bouwvolgorde

| Stap | Inhoud | Controle |
|---|---|---|
| 1 | `nav.ts`, `AdminNav`, layout (zijbalk, skip-link) | AC-3 t/m 6 |
| 2 | Zijwaarts scrollen weg: Facturen, Prijzen, Productteksten, mail-`pre` | AC-1 |
| 3 | `ui.tsx` (header, card, knoppen, tabs, badge, notice, paginering) en overal toepassen | AC-2 |
| 4 | Overzicht en Bestellingen | AC-7 |
| 5 | Bestelling en Retouren, focusbeheer bevestigingen | AC-8 t/m 10, 12 |
| 6 | Kortingen, Productteksten, Beoordelingen | AC-13 |
| 7 | Facturen, Mail, Statistieken, Logboek, Beheerders, Account, inlogschermen | AC-1, 2 |
| 8 | Woordenlijst in `nl.json` | AC-9, 14 |

## Keuzes voor de gebruiker of de eigenaar

1. **Menu op de telefoon:** een knop "Menu" (advies: simpel, werkt voor alle rollen, weinig code) of een vaste balk onderaan met Overzicht, Bestellingen, Retouren en "Meer" (één tik sneller, meer werk).
2. **Technische namen in waarschuwingen** (zoals `SUPPLIER_ORDERING`): houden als laatste zin "Voor je bouwer: …" (advies) of helemaal weg.
3. **Startscherm:** facturen en bezoek onderaan laten staan (advies) of van het overzicht halen; ze hebben al een eigen scherm en vragen geen handeling.

## Buiten scope (vraagt een functie)

- Teller bij Bestellingen en Retouren in het menu (extra query per pagina).
- Zoeken op een deel van het mailadres of op naam bij bestellingen.
- Kiezen van een artikel uit een lijst bij een actie, in plaats van het artikelnummer typen.
- Meer dan 100 artikelen bladeren bij Productteksten.
- Paneel als app op het beginscherm, met meldingen.

## Wat niet is geverifieerd

- Geen enkel formulier verstuurd: succes-, fout- en bezig-staten zijn uit de code afgeleid; openklappen is alleen bij een inkoopprijs en een retour bekeken.
- Alleen de rol eigenaar via de lokale doorgang; boekhouder en marketing uit `permissions.ts`.
- Mijn account, opzetten, een geldige uitnodiging, herstelcodes en uitloggen niet op het scherm gezien.
- Inhoud van de mail-iframes niet beoordeeld (buiten het paneel).
- Geen echte telefoon, schermlezer, 200 % zoom of Safari; contrast niet opnieuw gemeten.
- Gemeten op de dev-server met testdata (24 bestellingen, waarvan 5 te doen).

Gebruikte skills: geen; getoetst aan `docs/BEHEER.md`, `docs/BRAND.md`,
`docs/ACCESSIBILITY.md` en `.claude/rules/frontend.md`.
