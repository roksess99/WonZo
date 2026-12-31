# Beslissingen — WonZo

Het geheugen van het project. Elke keuze die niet uit de code af te leiden is,
staat hier met status, afhankelijkheden, datum en reden. **Zolang een
beslissing niet `DECIDED` is: niet gokken, vragen** — ook als het antwoord
voor de hand lijkt te liggen. Werk dat ervan afhangt blijft liggen.

## Statussen

| Status | Betekenis | Verplicht |
|---|---|---|
| `OPEN` | Nog niet beantwoord; er ontbreekt informatie (meting, offerte, advies) | — |
| `BLOCKED` | Wacht op een andere beslissing | `Depends on` met minstens één niet-`DECIDED` beslissing |
| `READY` | Afhankelijkheden `DECIDED`, informatie compleet; alleen het antwoord van de eigenaar ontbreekt | alle `Depends on` `DECIDED` |
| `DECIDED` | Beantwoord | `Decided` (datum), reden, en het verworpen alternatief |
| `SUPERSEDED` | Vervangen | `Superseded by` |

Claude zet een beslissing nooit zelf op `DECIDED`. Claude mag `BLOCKED` →
`READY` voorstellen als de afhankelijkheden beslist zijn.
`node scripts/validate-template.mjs` controleert nummers, statussen en
afhankelijkheden.

**Vorm van een beantwoorde beslissing** (voorbeeld):

```text
## D-99 · Korte titel

- **Status:** DECIDED
- **Depends on:** D-01
- **Decided:** 2026-01-31

Wat er besloten is, in één alinea.

**Waarom dit en niet het alternatief.** Het alternatief benoemen is het
belangrijkste deel: dat is wat je later opnieuw zou overwegen.

GEMETEN 2026-01-31 — omgeving en waarneming waarop het rust.

**Wat er niet in zit:** wat bewust is overgeslagen.
```

## Volgorde

```text
D-00 framework/hosting ──┬─► D-05 betaaldienst ──► D-09 retouren
                         ├─► D-06 database ──► D-07 beheer, D-19 backup/herstel
                         ├─► D-17 CI/CD
                         └─► D-18 observability
D-01 leverancier ────────┬─► D-02 assortiment, D-04 inkoop, D-13 verzending
                         ├─► D-16 kostprijs ──► D-03 prijsopbouw ──► D-08 kortingen
                         └─► D-22 voorraad en snapshot
D-01 + D-05 + D-18 ──────► D-10 privacy en cookies
D-01 + D-06 ─────────────► D-31 catalogus synchroniseren

Zonder afhankelijkheid (open): D-11, D-12, D-15, D-20, D-21, D-23, D-24, D-29, D-33, D-34, D-37, D-38, D-39, D-40, D-41
```

---

## D-00 · Framework en hosting

- **Status:** DECIDED
- **Depends on:** —
- **Decided:** 2026-10-05

WonZo wordt gebouwd met **Next.js** (routes in `src/app/`), **TypeScript**,
**pnpm** en **Tailwind CSS**, en draait bij **Hostinger** (pakket "Unlimited"
met Node.js) op `wonzo.nl`. Kleuren, maten en lettertypen komen als
CSS-variabelen uit `docs/BRAND.md`; Tailwind gebruikt die, geen UI-kit.

**Waarom dit en niet het alternatief.** De hele set ging al uit van een
serverrenderend React-framework met pnpm: de mappen in `CLAUDE.md`, de paden
in `.claude/rules/`, de Tailwind-klassen in `frontend.md` en de namen in
`.env.example`. Serverrendering is voor een webshop geen luxe (vindbaarheid,
een prijs zonder JavaScript-ronde), en één taal voor browser en server laat
beide dezelfde geldfunctie gebruiken. Verworpen: een ander framework of
gewone CSS — dat had regels, paden en variabelen laten herschrijven zonder dat
er een eis voor was. Gekozen door de eigenaar, op advies.

**Wat hiermee vaststaat** (eerder `AANNAME`): pnpm en de commando's in
`CLAUDE.md`; `src/app/` als routemap; de paden `src/middleware.ts` en
`src/proxy.ts` in `beveiliging.md` (de naam hangt af van de Next.js-versie);
Tailwind in `frontend.md`; `NEXT_PUBLIC_` in `.env.example`; `.next/` in
`.gitignore`; `pnpm dev` in `.claude/launch.json`. Niet: de donkere modus
(D-33).

**Opgave van de eigenaar (2026-10-05):** Next.js draait op dit
Hostinger-pakket; dat weet de eigenaar zeker. Dat is een opgave, geen eigen
meting van dit project. **Bij de eerste uitrol nagaan** (`docs/HOSTING.md`
§ 9), omdat het in een vorig project daar misging: bouwt Next.js op Hostinger (processen en geheugen); werken de
dependencies zonder native compilatie; overleeft `node_modules` de
uitrolmethode (pnpm-symlinks); bouwen op de server of een gebouwd artefact
uploaden; is een webhook-URL van buiten bereikbaar (D-05). Valt die meting
tegen, dan wordt deze beslissing herzien.

GEMETEN 2026-10-06 — eerste uitrol (bouwlog, door de eigenaar gedeeld): het
pakket "Unlimited" biedt "Node.js web app" ("Stuur je code, wij hosten het");
de bouw kloont `main`, gebruikt Node 24 en pnpm 11.20.0 (uit `packageManager`)
en installeert 382 pakketten in 12 s. `pnpm run build` bleef daarna hangen op
een vraag van pnpm om `node_modules` opnieuw te installeren; opgelost met
`verifyDepsBeforeRun: false` (`pnpm-workspace.yaml`). Valkuil: de gewone
Git-functie van een bestaande website kopieert de repo naar `public_html`
zonder te bouwen — de broncode stond daardoor kort leesbaar op wonzo.nl
(geen geheimen: `.env` staat niet in Git); verwijderd door de eigenaar.
Tweede bouw: de systeembibliotheek op de bouwserver is te oud voor de
compiler van Next.js 16.3 (`GLIBC_2.29 not found`, bekend als
vercel/next.js#96960, geen herstelde versie). Next valt terug op
WebAssembly, en daarmee kan het `next.config.ts` niet laden en werkt
Turbopack niet. Oplossing: `next.config.mjs` en `next build --webpack`;
`pnpm dev` blijft Turbopack. Alternatief, niet gekozen: Next.js terugzetten
naar een versie vóór 16.3 (wijziging van een afhankelijkheid, en de fout
komt terug bij de volgende upgrade).
Derde bouw: `NEXT_PUBLIC_SITE_URL` stond op `wonzo.nl` zonder `https://`
("Invalid URL" bij het bouwen); door de eigenaar gezet op `https://wonzo.nl`.

GEMETEN 2026-10-06 — **de site draait op https://wonzo.nl** (vanaf deze
machine, met curl): alle pagina's 200 (NL en EN), 308 voor `/nl/…`,
`/en/winkelwagen` en een oude productnaam, 404 voor onbekende adressen en
uitgesloten producten; `POST /api/cart` rekent goed (2 × € 29,99 + € 99,99
+ € 63,80 groot artikel = € 223,77) en weigert een fout verzoek met 400;
canonical en taallinks op `https://wonzo.nl`; antwoorden in ongeveer 0,1 s;
broncodebestanden geven 404, `.env` 403. Bouwen en starten werkt op dit
pakket: de bouw met webpack duurt ongeveer 36 s.
**Keuze van de eigenaar (2026-10-06):** zoekmachines mogen de site ook in de
testfase opnemen — geen `noindex`, geen schakelaar. Gevolg om te kennen:
Google kan voorbeeldproducten en -prijzen tonen tot de echte catalogus er
staat (fase 3).

**Na de livegang toegevoegd** (`next.config.mjs`): beveiligingsheaders
(HSTS zonder subdomeinen, nosniff, referrer-policy, framen verboden,
cross-origin-opener, geen camera/microfoon/locatie) en geen `X-Powered-By`.
Een volledige CSP voor scripts blijft een eigen taak
(`.claude/rules/beveiliging.md` § Headers en CSP). `NEXT_PUBLIC_SITE_URL`
wordt bij het laden gecontroleerd, met een duidelijke melding
(`src/lib/seo.ts`).

Nog open: beeldoptimalisatie voor echte productfoto's (fase 3, `sharp` staat
uit); volledige CSP; databases; webhook-URL.

**Wat er niet in zit:** de versies van Next.js en Tailwind (bij installatie,
na vragen — `ask`-regel), de database (D-06), het CI-platform (D-17).

---

## D-01 · Welke leverancier, en wat kan die API echt?

- **Status:** DECIDED
- **Depends on:** —
- **Decided:** 2026-10-05

Niet de verkooppraat maar het gemeten gedrag: `docs/api/LEVERANCIER.md`
helemaal invullen vóór er adaptercode komt. Lessen uit een vorig project
(`EERDER WAARGENOMEN`): een catalogus is niet altijd te bladeren; meerdere
verkopers per artikel maken "de prijs" een keuze; artikelnamen zijn niet te
vertalen.

**Gegeven door de eigenaar (2026-10-04):** leverancier BigBuy, met de
OpenAPI-documentatie (`docs/api/LEVERANCIER.md`). Wat die documentatie al
zegt en het ontwerp raakt (`GEDOCUMENTEERD`, niet gemeten): rate limits per
endpoint van 10 per uur voor bulklijsten en 1 per 5 s per artikel — de
catalogus moet dus als eigen kopie worden gesynchroniseerd; geen
zoek-endpoint; voorraad per magazijn met levertijd; een eigen
`internalReference` die na een timeout terug te zoeken is; geen webhooks.
**Besloten (eigenaar, 2026-10-05): BigBuy.** Gemeten in sandbox en productie
(`docs/api/LEVERANCIER.md`, `GEMETEN 2026-10-05`): één sleutel voor lezen en
bestellen; 22 hoofdgroepen in het Nederlands; productlijsten per hoofdgroep,
pagina's vanaf 0, koppelen op id; ongeveer 1 % van de catalogus op voorraad
(bevestigd in het account); fabrikantgegevens voor GPSR bij de meeste
artikelen; een eigen referentie bij bestellen die terug te zoeken is (404 als
hij niet bestaat); vervoerders naar Nederland met levertijden.

**Waarom dit en niet het alternatief.** Keuze van de eigenaar; de meting
bevestigt dat bladeren, voorraad, Nederlandse namen en bestellen via de API
mogelijk zijn. Een andere leverancier is niet onderzocht — dat is het
verworpen alternatief, en het blijft de uitweg als het lage voorraadpercentage
(vraag 6 in `docs/api/VRAGEN.md`) de winkel te klein maakt.

**Beantwoord (BigBuy, 2026-11-02, ticket A):** inkoopprijs én adviesprijs
zijn exclusief btw (`docs/api/VRAGEN.md` vraag 1).

**Nog open, niet blokkerend:** energielabel bij een artikel dat er een heeft; `order/check` en
bestellen testen (de sandbox heeft geen catalogus); voorraad per variant;
stabiliteit van de taxonomie-id's over de tijd.

---

## D-02 · Wat verkopen we wel en niet?

- **Status:** DECIDED
- **Depends on:** D-01
- **Decided:** 2026-10-05

Een harde grens als **allowlist in code**, niet als filter in de navigatie:
ook een directe URL naar een artikel buiten het assortiment levert niets op.

GEMETEN 2026-10-05 (productie, `docs/api/LEVERANCIER.md` § 2, § 7, § 10):
BigBuy heeft 22 hoofdgroepen, waaronder één voor volwassenen; artikelen kunnen
gereviseerd zijn (`condition`, bijv. `REFURBISHED_B`); in de steekproef had 2
van de 50 artikelen voorraad.

**Te beantwoorden:** welke productgroepen, welke bewust niet, en wat er gebeurt
met een groep die leeg blijft; **gereviseerde artikelen** uitsluiten of
duidelijk als gereviseerd tonen; artikelen **zonder voorraad** tonen of
verbergen.

**Besloten (eigenaar, 2026-10-05):** een artikel komt in de winkel als het
aan **alle** regels voldoet, afgedwongen in de code:

1. Het valt in een toegestane subcategorie:
   - Huis en koken: opslag en organisatie, meubilair, huisdecoratie (ook
     kaarsen en kandelaars), servies, keukengerei en bargerei;
   - Tuin: tuinmeubelen, parasols en zonneschermen, bewatering,
     houtskoolbarbecues en accessoires;
   - Sport en outdoor: kampeermeubelen en slaapuitrusting, thuis sporten;
   - Dierproducten: halsbanden en tuigen, manden en dekens, kleding.

   Gezocht op naam in de taxonomieboom, niet op vast id, tot de stabiliteit
   van de id's gemeten is.
2. De douanecode valt in **basis** of **licht** (`docs/ONDERZOEK.md` § 6).
3. Niet in de uitsluitingslijst van D-36, en geen elektrisch kenmerk of
   batterij in de naam; twijfelgevallen gaan naar een lijst voor de eigenaar.
4. Conditie **nieuw** — gereviseerde artikelen komen er niet in.
5. Voorraad > 0, vers gecontroleerd bij het afrekenen (D-31, D-22).
6. GPSR-gegevens aanwezig (fabrikant met adres).
7. Een prijsondergrens of minimumbestelling — de waarde volgt uit D-03 en
   D-13.
8. Verzendkosten bekend — gevolg van D-13 (2026-10-05): ze moeten vóór het
   bestellen te zien zijn. In de meting had 1 van de 382 artikelen er geen.

Merken worden niet uitgesloten: InnovaGoods, met de diepste voorraad, hoort
erbij. Woningtextiel komt later (D-36). Niet toegestaan zijn de overige
hoofdgroepen, waaronder de groep voor volwassenen.

**Waarom dit en niet het alternatief.** Het onderzoek (`docs/ONDERZOEK.md`
§ 6–7) toont dat deze categorieën leverbaar zijn, bij "wonen" passen en alleen
de basisplichten hebben. Verworpen: de hele catalogus tonen (99 % niet
leverbaar), elektronica (registratie bij Stichting OPEN, energielabel,
inname), en gereviseerde artikelen (uitleg en garantievragen bij elke
verkoop).

**Indeling (eigenaar, 2026-10-15):** thuis sporten staat niet meer onder
Buitenleven maar in een eigen hoofdcategorie **Sport**; Buitenleven houdt
kamperen. Het oude adres (`/buitenleven/thuis-sporten`,
`/en/outdoors/home-fitness`) leidt om met een 308. De toegestane
subcategorieën veranderen niet. **Buiten sporten** staat er nog niet in; de eigenaar kiest na deze meting:
in de meting van 2026-10-05 (`tmp/catalog-explore/producten.csv`, nieuw, op
voorraad, basis of licht, geen elektrisch woord in de naam) is wat er buiten
fitness te koop is vooral kleding, schoenen en ballen in losse maten met 1 tot 3 stuks,
plus wat D-36 uitsluit (zwemmen, opblaasbaar voor water). Wel diep op
voorraad, en nog niet toegestaan: "Fitness en lichaamsbeweging ›
Accessoires" (3 artikelen van InnovaGoods): een keuze voor de eigenaar.

**Eigenaar (via de gebruiker, 2026-11-17): "Fitness en lichaamsbeweging ›
Accessoires" komt erbij**, onder Sport › Thuis sporten; buiten sporten blijft
eruit. Gebouwd (2026-11-17): een regel in `src/lib/catalog/assortment.ts`,
op de naam zoals gemeten in de boom (2026-10-05: 93 artikelen in die groep,
vóór de selectie). De artikelen gaan door dezelfde selectieregel (douanecode, D-36, geen
elektrisch kenmerk, voorraad, GPSR). Verworpen: buiten sporten (vooral
kleding en ballen in losse maten met 1 tot 3 stuks, en wat D-36 uitsluit).

**Gebruiker (2026-12-08): uitverkocht tonen in plaats van een 404**, na de
SEO-audit (vijf producten uit de steekproef van 27-11 gaven een 404; komt de
voorraad terug, dan begint zo'n pagina bij Google weer bij nul). Regel 5
blijft: zonder voorraad is een artikel niet te koop en staat het nergens in
de winkel. Alleen zijn eigen pagina blijft bestaan. Uitwerking door Claude,
te bevestigen:

- alleen als voorraad de **enige** reden is; elke andere reden (D-36,
  GPSR, verzendkosten, niet meer bij de leverancier) blijft een 404;
- **30 dagen** na het moment dat het artikel voor het laatst verkoopbaar
  was (`last_sellable_at`, migratie 0016), daarna een 404. Wat al
  uitverkocht was vóór deze migratie, heeft geen datum en blijft een 404;
- de pagina toont de prijs van nu (zonder actie), "Tijdelijk uitverkocht",
  geen levertijd en geen knop; markering `OutOfStock`;
- niet in categorieën, zoeken, gidsen, sitemap of IndexNow; de winkelwagen
  meldt het als niet leverbaar (gemeten lokaal: `status: "unavailable"`).

Verworpen: een 404 zodra de voorraad op is (zoals het was); de pagina laten
staan zonder einde (dan blijven pagina's van verdwenen artikelen eeuwig in
de index). Gebouwd: `toSoldOutProduct` (`src/lib/catalog/bigbuy/map.ts`),
`getSoldOutProduct` (`src/lib/catalog/provider.ts`).

**Voorstel uit het onderzoek** (`docs/ONDERZOEK.md` § 6): selectie op
toegestane subcategorie, douanecode basis of licht, geen elektrisch kenmerk,
conditie nieuw, voorraad, GPSR-gegevens aanwezig en een prijsondergrens. Met
deze regels blijven er rond de 740 artikelen over (2026-10-05), waarvan ruim
100 met diepe voorraad — vooral InnovaGoods.

---

## D-03 · Van inkoopprijs naar verkoopprijs

- **Status:** DECIDED
- **Depends on:** D-01, D-16
- **Decided:** 2026-11-02

De beslissing waar het meeste geld in zit. Inkoop is meestal excl. btw en
advies meestal incl. (`EERDER WAARGENOMEN`: weken 21 % te hoge prijzen) —
controleer met een schermafdruk van het platform. Opslag per groep werkt beter
dan één percentage; de sleutel van de opslag moet overal gelijk zijn.

**Te beantwoorden:** vaste opslag of per groep; waar de regel aan hangt; wat er
gebeurt zonder adviesprijs; minimummarge.

**Antwoord (gebruiker, 2026-11-02): opslag op de inkoopprijs.** Een
standaardopslag voor het hele assortiment, met per subcategorie een
afwijkende opslag; de regel hangt aan de subcategorie van het artikel zelf
(`docs/PRIJZEN.md` § 1). Zonder standaardopslag geldt de adviesprijs plus
btw. Altijd: nooit onder de ondergrens (D-16). Een opslag onder 0 of boven
1000 % wordt geweigerd. De percentages stelt de eigenaar in het paneel in
(`/beheer/prijzen`). Verworpen: de adviesprijs als basis met een percentage
per groep, en één opslag zonder uitzonderingen. Bevestigd door de
gebruiker (2026-11-02), samen met D-16.

**Gebouwd (2026-11-02):** `src/lib/pricing/rules.ts` (rekenwerk, puur),
`src/lib/discounts/store.ts` (opslaan, met de versie en het logboek),
`/beheer/prijzen`, migratie 0012. De tussenafspraak hieronder geldt zolang
er geen standaardopslag is ingevuld.

**Afspraak tot deze beslissing** (eigenaar, 2026-10-06): de echte catalogus
wordt gebouwd en lokaal getest, maar de BigBuy-sleutel komt pas op de live
site als de prijsregel vaststaat — anders staan echte artikelen met
mogelijk 21 % te lage prijzen op een vindbare site (de adviesprijs is
vermoedelijk excl. btw, `docs/api/LEVERANCIER.md` § 6). Eerst het antwoord
van BigBuy op vraag 1 (`docs/api/VRAGEN.md`).

**BigBuy (2026-10-22):** vraag 1 en 3 niet beantwoord; BigBuy wil een eigen
ticket met schermafdrukken (ticket A in `docs/api/VRAGEN.md`). Hun uitleg over
de MIP ("de prijzen in de kostenanalyse zijn inclusief btw") gaat over hun
eigen verkoopplatform, niet over de API: geen antwoord op onze vraag.

**BigBuy (2026-11-02, ticket A): `wholesalePrice` én `retailPrice` zijn
exclusief btw.** De btw-vraag uit de afspraak hierboven is daarmee beantwoord;
D-03 blijft BLOCKED op D-16. Gevolg tot de prijsregel er is: `sellingPrice`
(`src/lib/pricing/index.ts`) neemt de adviesprijs nu als prijs incl. btw, dus
de lokale winkel met de echte catalogus stond 21 % te laag. Live staat de
catalogus op mock. Wat `inShopsPrice` is: niet beantwoord.

**Tussenafspraak (gebruiker, 2026-11-02), tot de prijsregel:** de
verkoopprijs is de adviesprijs plus btw (`docs/PRIJZEN.md` § 1: "geen
prijsregel betekent de adviesprijs"), één keer afgerond, half naar boven
(`sellingPrice`, `src/lib/pricing/index.ts`). Het tarief is dat van het
artikel (`vatRateBasisPoints`, uit het `taxRate` van BigBuy). Geen opslag, geen ondergrens: dat blijft deze beslissing. De
voorbeeldproducten hebben nu een adviesprijs exclusief btw, zo gekozen dat
de getoonde prijs gelijk blijft (29,99 en vier andere kunnen dat niet in hele
centen en staan een cent lager). De afspraak "sleutel pas live na de
prijsregel" blijft staan.

`AANNAME`: het `taxRate` van BigBuy is het Spaanse tarief (BigBuy zit in
Spanje); het Nederlandse tarief voor dit assortiment is 21 % (`WETTELIJK`,
te bevestigen door de boekhouder, D-15). GEMETEN 2026-10-05 (de verkenning in
`tmp/catalog-explore`, de vier hoofdgroepen): `taxRate` 21 bij 132.086
artikelen, 10 bij 457 en 4 bij 39 — de Spaanse tarieven; Nederland kent geen
10 of 4 %. Daarom komt een artikel met een ander tarief dan 21 % niet in de
winkel (`src/lib/catalog/bigbuy/map.ts`), met de reden in het oordeel: de
eigenaar kijkt eerst. Hoeveel verkoopbare artikelen dat raakt, is niet
gemeten (de volgende ronde van de catalogus laat het zien).

---

## D-04 · Wie koopt er in: een mens of de code?

- **Status:** OPEN
- **Depends on:** D-01

Automatisch doorbestellen is het grootste risico in het systeem. Eerder bleef
het bewust handwerk zodat annuleringen binnen minuten te honoreren waren; voor
een beginnende winkel de aanbevolen start. Automatiseren kan pas met een aparte
sleutel, een idempotente bestel-call en de `UNKNOWN`-afhandeling uit
`docs/STATE_MACHINES.md`. (Dat was het advies uit de template; de eigenaar
koos anders, zie hieronder. Een aparte bestelsleutel kent BigBuy niet.)

**Antwoord van de eigenaar (2026-10-05): automatisch.** Niemand koopt met de
hand in. Een bestelling van een klant wordt direct bij BigBuy geplaatst; het
tegoed (`moneybox`) of PayPal bij BigBuy moet genoeg geld bevatten, anders
mislukt de bestelling bij BigBuy. Status blijft `BLOCKED` tot D-01 `DECIDED`
is (de validator dwingt die volgorde af); de keuze zelf staat vast.

Wat er nog beantwoord moet worden binnen die keuze:

- **Wanneer "direct"**: na `PAID` (betaling bevestigd door de betaaldienst),
  nooit eerder — anders koopt de winkel in voor een klant die niet betaald
  heeft. Is er een korte wachttijd voor een hold-controle (`AMOUNT_MISMATCH`,
  `FRAUD_REVIEW`)?
- **Te weinig tegoed of BigBuy weigert, terwijl de klant betaald heeft**:
  opnieuw proberen na opwaarderen (met dezelfde `internalReference`), of
  terugbetalen? Wie krijgt de melding?
- **PayPal als betaalmiddel bij BigBuy**: of een bestelling met `paypal`
  zonder handeling van een mens wordt afgerekend, is een `AANNAME` — meten in
  de sandbox. `moneybox` lijkt de enige volledig automatische route.
- **Annuleren door de klant** nadat er besteld is: de documentatie kent geen
  annuleer-endpoint (`GEDOCUMENTEERD`) — wat zeggen we de klant?
- **Prijsverschil**: wijkt het bedrag van BigBuy (`/order/check`) af van de
  bevroren inkoopprijs, wordt er dan toch besteld, en tot welk verschil?

**Antwoorden van de eigenaar (2026-10-10):**

- **Wanneer:** direct nadat de betaaldienst `PAID` bevestigt, nooit eerder.
  Klopt het bedrag niet, dan blijft de bestelling staan voor de eigenaar.
- **Te weinig tegoed of BigBuy weigert:** meteen een melding aan de eigenaar,
  24 uur opnieuw proberen met dezelfde `internalReference`; lukt het dan nog
  niet, dan kiest de eigenaar: opnieuw proberen of terugbetalen.
- **Betalen bij BigBuy: alleen `moneybox`.** Het saldo staat altijd in het
  beheerpaneel. Kan: `GET /rest/user/purse` geeft het saldo als string
  (`GEMETEN` 2026-10-05, productie `"0.00"`), 1 per seconde
  (`GEDOCUMENTEERD`). Een opwaardeerfunctie of transactieoverzicht heeft de
  API niet.
- **Annuleren:** opnieuw nagekeken (2026-10-10). De API heeft geen
  annuleerfunctie: het woord komt in `doc.json` niet voor (`GEDOCUMENTEERD`).
  Volgens de BigBuy Academy kan een bestelling alleen via een ticket in het
  BigBuy-paneel worden geannuleerd, zolang hij nog niet in voorbereiding is;
  "Standard Shipment" niet meer na validatie (`AANNAME`: zoekresultaat, de
  pagina zelf was niet te openen). De klant hoort dus: annuleren kan niet
  meer, retourneren binnen 14 dagen wel.
- **Prijsverschil:** een klein verschil wordt geaccepteerd, uitgedrukt in een
  percentage; het getal wordt nog bevestigd.

**Aangevuld door de eigenaar (2026-10-10):**

- **Eigen annuleervenster van 30 minuten.** Na de betaling kan de klant
  30 minuten zijn bestelling annuleren of zijn gegevens aanpassen; pas daarna
  gaat de bestelling naar BigBuy. Dit vervangt "direct" hierboven: na `PAID`
  én na het venster. Annuleren binnen het venster betaalt automatisch terug
  via de betaaldienst. Aan te passen zijn naam, adres, telefoon en e-mail;
  artikelen en aantallen niet (dat verandert het bedrag): daarvoor annuleren
  en opnieuw bestellen.
- **Prijsverschil: tot 10 %** hoger dan de bevroren inkoopprijs wordt er
  doorbesteld; daarboven blijft de bestelling staan voor de eigenaar.

**BigBuy (2026-10-22):** bevestigd dat de API niet kan annuleren; annuleren
via een ticket zolang de bestelling niet in voorbereiding is. BigBuy wijst op
**"Schedule your orders"**: bestellingen inplannen en vóór de verwerking zelf
annuleren. Onze eigen 30 minuten blijven; of hun inplannen er iets aan
toevoegt (en of het via de API werkt) wordt gevraagd. Keuze voor de eigenaar
zodra dat antwoord er is.

**Gebouwd (2026-10-12, fase 6):** `src/lib/orders/purchasing.ts`. Opnieuw
proberen na een weigering is een overgang `REJECTED → SUBMITTING` die in
`docs/STATE_MACHINES.md` nog niet stond; D-04 gaat voor, de tabel is
aangepast. Inkopen staat uit tot `SUPPLIER_ORDERING=live` in productie.

**Gebruiker (2026-11-13): na 24 uur weigeren automatisch terugbetalen.**
Dit vervangt "daarna kiest de eigenaar" hierboven voor een weigering. Lukt
inkopen bij BigBuy 24 uur lang niet, dan annuleert de winkel de bestelling
zelf en betaalt het hele bedrag terug via Mollie. De klant krijgt de gewone
annuleringsmail, en was er al een factuur, dan volgt de creditnota zoals bij
elke annulering. In de tussentijd krijgt de beheerder bij de eerste
weigering een mail: het tegoed bij BigBuy opwaarderen, met de waarschuwing
dat er na 24 uur vanzelf wordt terugbetaald; na de terugbetaling volgt een
tweede mail. **Prijs meer dan 10 % hoger: de eigenaar blijft kiezen**
(gebruiker, 2026-11-13). Verworpen: meteen bij de eerste weigering
terugbetalen (een te laag tegoed is binnen een dag op te lossen), en een
kortere termijn.

Uitwerking, te bevestigen: nooit automatisch terugbetalen als een deel van
de bestelling (mogelijk) al bij BigBuy is (`SUBMITTING`, `UNKNOWN`,
`PLACED` …) — BigBuy kan niet annuleren, dus dan betaalt de winkel voor iets
dat toch geleverd wordt; ook niet bij een bestelling met een hold. In die
gevallen blijft het zoals het was: na 24 uur kiest de eigenaar. Een
uitblijvend antwoord (`UNKNOWN`) leidt nooit tot terugbetalen.

Let op: D-07 zegt "terugbetalen blijft altijd bij de eigenaar"; dat gaat over
wie in het paneel mag terugbetalen. Deze automatische terugbetaling is een
keuze van de gebruiker en staat los van dat recht. De eigenaar weet het nog
niet: voorleggen. Gebouwd in `src/lib/orders/purchasing.ts`
(`cancelAfterGivingUp`), verstuurd door de geplande taak
(`src/app/api/cron/orders/route.ts`).

**Eigenaar (via de gebruiker, 2026-11-17): de eigenaar keurt de
terugbetaling goed in het beheerpaneel.** Dit vervangt "automatisch
terugbetalen" van 2026-11-13: lukt inkopen 24 uur niet, dan annuleert de
winkel niet zelf. De bestelling komt in "vraagt aandacht" met het hele bedrag
klaar om terug te betalen; de eigenaar bevestigt dat bedrag met één knop
(annuleren en volledig terugbetalen) of kiest "opnieuw proberen". Zo blijft
terugbetalen bij de eigenaar (D-07). Wat blijft: de mail aan de beheerder bij
de eerste weigering (tegoed opwaarderen), nu met "na 24 uur vraagt de
bestelling je goedkeuring om terug te betalen"; de klant krijgt bij de
annulering de mail "we konden niet leveren". Verworpen: automatisch
terugbetalen (2026-11-13).

**Gebruiker (2026-12-31): een terugboeking stopt de inkoop.** Staat een
bestelling stil (hold), dan bestelt de winkel niets bij BigBuy tot de
beheerder kiest: toch doorzetten, of annuleren. Voorheen gold dat alleen
zolang de bestelling nog niet op inkoop wachtte. Uitwerking door Claude, te
bevestigen: het geldt voor elke hold, niet alleen een terugboeking; een
terugboeking vervangt een andere reden om stil te staan; de 24 uur opnieuw
proberen loopt door tijdens het stilstaan (daarna volgt nog één poging, en dan
kiest de eigenaar).

**Gebouwd (2026-11-17):** de geplande taak annuleert en betaalt niet meer
zelf terug (`cancelAfterGivingUp` is weg). Na 24 uur stopt het opnieuw
proberen, krijgt de beheerder de melding "lukt al 24 uur niet" en staat de
bestelling in "vraagt aandacht" met de bestaande knoppen "annuleren en
terugbetalen" (bedrag bevestigen) en "opnieuw proberen". De overgang
`FULFILLMENT_PENDING → CANCELLED` mag weer alleen door de beheerder. De klant
krijgt de mail "we konden niet leveren" als de bestelling geannuleerd is met
een inkooporder waarop de winkel na 24 uur stopte
(`cancelledAsUndeliverable`), wie de knop ook indrukte. Integratietest:
`tests/integration/purchasing.test.ts`.

---

## D-05 · Betaaldienst

- **Status:** DECIDED
- **Depends on:** D-00
- **Decided:** 2026-10-10

**Besloten (eigenaar, 2026-10-10): Mollie**, met de betaalpagina van Mollie
(hosted checkout): de klant kiest daar, kaartgegevens komen nooit langs onze
site. Methodes bij de start: **iDEAL, Apple Pay, Google Pay en creditcard**.
Google Pay staat bij Mollie onder kaarten en is daar in bèta; het wordt in het
dashboard aangezet (`GEDOCUMENTEERD`, docs.mollie.com, 2026-10-10). Kosten:
iDEAL € 0,32, kaarten 1,80 % + € 0,25 (consumentenkaart in de EER) per
geslaagde betaling. Met kaarten kan een terugboeking (`CHARGED_BACK`)
voorkomen; die route staat in `docs/STATE_MACHINES.md`. Het account komt na
de zakelijke rekening; de eigenaar zet de testsleutel zelf in `.env`.
**De zakelijke rekening is er** (opgave eigenaar, 2026-10-31): het
Mollie-account kan worden aangevraagd.

**Waarom dit en niet het alternatief.** Nederlands, iDEAL als kern, geen vaste
kosten, en een webhook die alleen het id stuurt — de status komt altijd van
de API, wat onze regel "betaalstatus van de betaaldienst" vanzelf afdwingt.
Verworpen: een eigen betaalformulier met Mollie Components (meer werk, meer
plichten rond kaartgegevens) en andere diensten (niet onderzocht; de voorkeur
van de eigenaar was duidelijk). Achteraf betalen blijft later (D-35).

**Eis (eigenaar, 2026-10-05): iDEAL** moet erbij — 58 % van de online
betalingen in Nederland (`docs/ONDERZOEK.md`), en het bekende logo is zelf
een vertrouwenssignaal. Achteraf betalen is een aparte keuze (D-35).

**Te beantwoorden:** welke dienst en methodes; webhook met handtekening of
alleen "opvragen"; ondersteunt hij idempotentiesleutels; mapping van zijn
statussen naar `docs/STATE_MACHINES.md` § Payment; geldigheid van een
betaalpoging; zijn rol onder de AVG; toegankelijkheid van zijn betaalpagina;
zijn bestellingen van € 0 toegestaan. Architectuur: `docs/PAYMENTS.md`.

**Voorkeur van de eigenaar (2026-10-10): Mollie**, nog niet beslist: eerst
moet de zakelijke rekening er zijn. Vóór `DECIDED` de vragen hierboven voor
Mollie uitzoeken en waar mogelijk meten (testmodus).

GEDOCUMENTEERD (docs.mollie.com en mollie.com, geraadpleegd 2026-10-10) — de
vragen hierboven voor Mollie:

- **Methodes:** iDEAL (sinds 2025 iDEAL 2, geen bankkeuze meer bij ons),
  kaarten, PayPal, Klarna/in3 (achteraf betalen is D-35: later).
- **Webhook zonder handtekening:** Mollie stuurt alleen `id`; de status
  haal je zelf op bij de API. Dat is precies de route "body alleen als
  aanleiding" (`docs/PAYMENTS.md` § Webhooks). Antwoord `200`, ook voor een
  onbekend id; anders tot 10 pogingen in ongeveer 26 uur; 15 s timeout. Een
  webhook-URL moet van buiten bereikbaar zijn (niet `localhost`).
- **Idempotentie:** header `Idempotency-Key` op elke POST (ook
  terugbetalingen); de sleutel geldt één uur, zelfde sleutel met andere
  inhoud geeft 400. Na dat uur beschermt alleen ons eigen intent-record plus
  `metadata` (order-id, payment-id) en reconciliatie.
- **Statussen:** `open`, `pending`, `authorized`, `paid`, `canceled`,
  `expired`, `failed`; terugbetalingen `queued`, `pending`, `processing`,
  `refunded`, `failed`, `canceled`. Mapping naar `docs/STATE_MACHINES.md`:
  open/pending → `PENDING`, authorized → `AUTHORIZED`, paid → `PAID`,
  canceled → `CANCELED`, expired → `EXPIRED`, failed → `FAILED`.
- **Geldigheid van een betaalpoging:** iDEAL 15 minuten, kaart 30 minuten,
  PayPal 6 uur (Mollie raadt aan niet te voorspellen maar op de webhook te
  wachten). Past binnen de 60 minuten van onze snapshot: de klant kan binnen
  die tijd opnieuw proberen. (Sinds 2026-11-17 is de snapshot 30 minuten
  geldig, D-22: een kaartbetaling kan dan na de snapshot nog slagen.)
- **Bedrag:** als string met twee decimalen (`"22.77"`); één valuta per
  betaling. Een betaling van € 0 gaat niet via Mollie: die slaan we over
  (`.claude/rules/geld.md`).
- **Reconciliatie:** lijst van betalingen, gepagineerd, zonder filter op
  metadata of datum: per lokale betaling de payment ophalen op het
  opgeslagen id is de route.
- **Kosten:** iDEAL € 0,32 per geslaagde transactie, geen vaste kosten
  (mollie.com; een bron van januari 2026 noemde € 0,29 — op de prijspagina
  controleren).

GEMETEN 2026-11-13 — testmodus, testsleutel van de eigenaar,
`scripts/measure-mollie.mjs` (door de eigenaar gedraaid), met precies de
inhoud die de winkel stuurt:

- **Methodes:** iDEAL, Apple Pay en creditcard staan op `activated`; ook
  Klarna, Riverty en Pay by Bank. Die laatste drie biedt de winkel niet aan:
  ze vraagt alleen om de methodes van D-05 (`METHODS`,
  `src/lib/payments/mollie.ts`). Een betaling met die lijst wordt
  aangenomen (HTTP 201).
- **Vervaltijd:** een betaling met de drie methodes, nog zonder gekozen
  methode, verloopt na **15 minuten** (`expiresAt` − `createdAt`).
- **Dubbele sleutel:** dezelfde `Idempotency-Key` met dezelfde inhoud geeft
  dezelfde betaling terug (HTTP 201, 73 ms). Dezelfde sleutel met een ander
  bedrag wordt geweigerd: HTTP 400, "idempotency key that you used before
  with different parameters". De winkel gebruikt een sleutel maar één keer,
  met een bedrag uit de snapshot; de nagebootste Mollie in de tests doet nu
  hetzelfde (`tests/integration/fake-mollie.ts`).
- **Snelheid:** eerste aanmaak 1,4 s, daarna onder 0,2 s; ruim binnen de
  timeout van 10 s.
- **Betaald:** op de testbetaalpagina "Paid" gekozen (eigenaar); Mollie meldt
  daarna `status: paid`, `method: ideal`, `paidAt` 82 s na het aanmaken.
  Een betaalde betaling heeft geen `expiresAt` meer.

GEMETEN 2026-11-13 — een hele bestelling, lokaal (`pnpm dev`, dev-database,
testsleutel, `CHECKOUT_ENABLED=true` alleen lokaal), in de browser door
Claude, met testgegevens: WZ-2026-00024, € 14,90 + € 5,95 = € 20,85. De
winkel stuurt de klant naar Mollie; daar staat € 20,85, "R.M.A. Marketing"
en "WonZo WZ-2026-00024". Mollie toont Apple Pay en Google Pay bovenaan
("Express Checkout werkt niet in testmodus"), daaronder iDEAL | Wero en
Kaart. iDEAL → testbank → "Betaald" → terug op de statuspagina: "Bedankt, je
betaling is binnen", met het annuleervenster tot 30 minuten later. In het
paneel: bestelling en betaling `Betaald`, "Betaald door reconciliation" (de
statuspagina vroeg het Mollie zelf, zonder webhook), en de melding "Mollie
staat in testmodus". Daarna binnen het venster geannuleerd op de
statuspagina ("Je krijgt € 20,85 terug"): de bestelling staat op
`Geannuleerd` en de terugbetaling van € 20,85 op "Verstuurd naar Mollie",
met een regel in het logboek. Dat ze op "terugbetaald" komt, is nog niet
gezien (dat doet de geplande taak).

Nog te meten: of de vervaltijd verandert als de klant een methode kiest
(kaart: 30 minuten volgens de documentatie), de volgorde van de webhooks
(vraagt een adres dat Mollie van buiten bereikt), en wanneer een
terugbetaling in testmodus op "refunded" komt. Nog uit te zoeken:
de rol van Mollie onder de AVG (`docs/PRIVACY.md`) en de toegankelijkheid
van de betaalpagina.

---

## D-06 · Database

- **Status:** DECIDED
- **Depends on:** D-00
- **Decided:** 2026-10-06

Dat er een database met transacties komt staat vast (D-25). Hier gaat het om
**welke**, en hoe migraties lopen.

`AANNAME` in de set die hiermee bevestigd of aangepast wordt: een database op
een server (`DATABASE_HOST/PORT/USER` in `.env.example`), rijvergrendeling
met `SELECT … FOR UPDATE` en `IF NOT EXISTS` in migraties
(`.claude/rules/database.md`, `docs/HOSTING.md`).

**Besloten (eigenaar, 2026-10-06): MySQL bij Hostinger**, in hetzelfde
pakket als de winkel, te bekijken met phpMyAdmin. De catalogus komt erin
(D-31), en straks bestellingen, tellers en audit (fase 4).

**Waarom dit en niet het alternatief.** Alles bij één partij die al betaald
wordt, met een beheerscherm dat de eigenaar kent. Verworpen: een database bij
een andere partij (bijv. PostgreSQL als dienst) — een extra verwerker voor de
AVG, een extra rekening en een verbinding over het internet; en een bestand
op de server voor de catalogus (D-31) — de eigenaar wil de gegevens kunnen
bekijken, en fase 4 heeft de database toch nodig.

`AANNAME`: wat Hostinger "MySQL" noemt is op gedeelde hosting vaak MariaDB;
welke en welke versie wordt gemeten, met wat de hosting toestaat
(transacties, `SELECT … FOR UPDATE`, gegenereerde kolommen —
`docs/HOSTING.md` § 5) op een wegwerptabel.

GEMETEN 2026-10-06 — `wonzo_dev` bij Hostinger, via Remote MySQL vanaf de
machine van de eigenaar (`scripts/db-check.mjs`): **MariaDB 11.8.9**; InnoDB,
utf8mb4 / utf8mb4_unicode_ci; isolatie **READ-COMMITTED**; tijdzone SYSTEM =
UTC; `sql_mode` **zonder strikte modus** (IGNORE_SPACE, NO_AUTO_CREATE_USER,
NO_ENGINE_SUBSTITUTION); `wait_timeout` **20 s**; max_allowed_packet 1 GB;
gebruiker heeft alle rechten op alleen die database. Verbinding in 127 ms.
Werkt: tabel maken (ook `IF NOT EXISTS`), emoji en accenten, BIGINT exact,
unieke sleutel (ER_DUP_ENTRY), rollback, `SELECT … FOR UPDATE` (tweede
verbinding wacht en krijgt ER_LOCK_WAIT_TIMEOUT), gegenereerde kolommen
(STORED en VIRTUAL), JSON, `ON DUPLICATE KEY UPDATE`, `GET_LOCK`.

Gevolgen voor de code: elke verbinding zet zelf een **strikte `sql_mode`**
(anders knipt de database te lange tekst of te grote getallen stil af) en
tijdzone UTC; de pool sluit ongebruikte verbindingen **vóór 20 s**;
vergrendelen altijd expliciet met `FOR UPDATE` (bij READ-COMMITTED geen
gap-locks).

**Migraties in productie** (eigenaar, 2026-10-06): **automatisch bij elke
uitrol, vóór de bouw** — het bouwscript draait eerst de migraties, met een
slot (`GET_LOCK`) zodat ze nooit dubbel lopen. Mislukt een migratie, dan
stopt de uitrol en blijft de vorige versie draaien. Daarom voegt een migratie
alleen toe; iets weghalen gebeurt pas in een latere uitrol, als de code het
niet meer gebruikt (`docs/HOSTING.md` § 4). Verworpen: met de hand vanaf de
computer van de eigenaar — vergeten betekent nieuwe code tegen een oude
database, en de live database zou van buiten bereikbaar moeten zijn.

GEMETEN 2026-10-06 — eerste uitrol met database: de bouwserver bereikt de
live database `u676833780_wonzo` met `DATABASE_HOST=localhost`
(`[db-migrate] … 0 applied, 0 pending`); `https://wonzo.nl/api/health` geeft
`database: ok`. Migreren bij elke uitrol werkt dus.

Daarbij gezien (D-00): de CDN van Hostinger vervangt onze
`Content-Security-Policy`-header door zijn eigen (`upgrade-insecure-requests`);
de andere beveiligingsheaders komen wel aan. Framen blijft verboden via
`X-Frame-Options: DENY`. Een volledige CSP zal via de CDN-instellingen of een
andere weg moeten — uitzoeken als die aan de beurt is.

GEMETEN 2026-10-10 — `wonzo_test` (derde database, Remote MySQL, alleen het
IP van de eigenaar), `pnpm test:db`, 16 integratietests groen: migraties van
leeg tot nu (0001 en 0002); foreign keys werken; vijf gelijktijdige bestellingen
met dezelfde sleutel geven één order; de teller geeft tien gelijktijdige
transacties 1 tot en met 10 en een nummer terug bij een rollback (geen gat);
van twee gelijktijdige statusovergangen gaat er precies één door. Een
JSON-kolom komt via mysql2 al geparsed terug (object, geen tekst).

**Nog open binnen deze beslissing:** backups en point-in-time-herstel
(D-19).

---

## D-07 · Beheerpaneel, inloggen en rechten

- **Status:** OPEN
- **Depends on:** D-06

Uitgangspunten staan in `.claude/rules/beveiliging.md` (MFA verplicht, sessies
in de database, rechten per onderdeel, audit).

**Te beantwoorden:** pad van het paneel; welke rechten bestaan; sessieduur
(inactief en absoluut); wie mag terugbetalen en tot welk bedrag zonder tweede
persoon.

**Eigenaar (2026-10-10):** inloggen met tweestapsverificatie (2FA) — in lijn
met "MFA verplicht" in `.claude/rules/beveiliging.md`. De andere vragen
hierboven blijven open.

**Eigenaar (2026-10-12)**, op basis van een aangeleverde bouwbeschrijving van
een ander paneel:

- **Pad `/beheer`**, buiten de taaltak van de winkel; alleen Nederlands, licht
  thema, `noindex` en een regel in `robots.txt`.
- **Drie vaste rollen**, geen rechten per persoon: **eigenaar** (alles),
  **boekhouder** (facturen), **marketing** (kortingen, beoordelingen,
  statistieken). Eén recht per scherm. Prijzen, beheerders en
  **terugbetalen blijven altijd bij de eigenaar**; de laatste actieve eigenaar
  kan niet gedegradeerd of uitgeschakeld worden.
- **Inloggen (2FA) wordt als laatste gebouwd**, zodat testen niet steeds een
  code vraagt. Tot dan opent het paneel alleen lokaal: `pnpm dev`,
  `ADMIN_DEV_LOGIN=true` én het adres `localhost`. In productie geeft
  `/beheer` "niet gevonden". De rechtencontrole staat vanaf het begin in elke
  pagina, actie en route.
- **Order on hold** (bijv. afwijkend bedrag): de beheerder kiest zelf tussen
  "toch doorzetten" (met reden) en "annuleren en volledig terugbetalen" (met
  bevestiging van het bedrag); allebei in het auditlog.

**Eigenaar (2026-10-13), afwijkende of te late betaling:** een betaling die
Mollie als betaald meldt nadat hij hier al verlopen of mislukt was, wordt als
betaald vastgelegd (alleen op het antwoord van Mollie zelf); de bestelling
komt in "vraagt aandacht" en de beheerder betaalt terug met een knop. Is er
een ander bedrag betaald dan de bestelling vroeg, dan annuleert de beheerder
en betaalt terug wat er binnenkwam — het bedrag zoals Mollie het meldt wordt
daarvoor bij de betaling vastgelegd (een terugbetaling kan niet meer zijn dan
wat er betaald is). Nooit automatisch, en een bestelling wordt
nooit vanzelf heropend. Verworpen: automatisch terugbetalen.

**Eigenaar (2026-10-19), inloggen:**

- **Sessieduur:** opnieuw inloggen na **30 minuten** zonder iets te doen, en
  altijd na **12 uur**. Verworpen: 15 of 60 minuten, 8 of 24 uur.
- **De lokale doorgang blijft**, alleen voor ontwikkelen: `pnpm dev`,
  `ADMIN_DEV_LOGIN=true` én localhost. In productie werkt hij nooit (getest).
  Verworpen: hem weghalen (ook lokaal elke keer een code).
- **De app koppelen met een QR-code:** pakket **uqr 0.1.3** (toestemming
  eigenaar 2026-10-19; uitgebracht 2026-04-03, geen afhankelijkheden, 79 kB,
  MIT, geen bekende lekken). Verworpen: `qrcode` (21 pakketten mee, deels
  voor een opdrachtregelprogramma) en alleen overtypen.

**Gebouwd (2026-10-19)** volgens `.claude/rules/beveiliging.md` §
Authenticatie en § Sessies (`src/lib/admin/auth.ts`, `crypto.ts`,
`policy.ts`, migratie 0011): mailadres, wachtwoord (scrypt) en code (TOTP)
in één formulier, één melding voor elke misser; het TOTP-geheim versleuteld
met `ADMIN_TOTP_KEY`; een code werkt één keer; tien herstelcodes, gehasht,
elk één keer, met een mail bij gebruik; limieten per account (5 per kwartier,
20 per dag) en per adres (20 per kwartier, 100 per dag), nooit voorgoed;
sessies in de database als hash, met "overal uitloggen"; de eerste eigenaar
via `/beheer/opzetten`, beschermd met `ADMIN_SETUP_TOKEN` en gesloten door een
rij in `admin_setup`; daarna uitnodigingen per mail (48 uur, één keer). Het
scherm "Beheerders" (alleen de eigenaar) nodigt uit, wijzigt de rol,
schakelt uit en in en stelt de toegang opnieuw in; nooit bij jezelf, nooit
de laatste eigenaar. Een rolwijziging, uitschakelen en opnieuw instellen
beëindigen de sessies van die beheerder. Alles in het logboek.

`AANNAME`: scrypt met N = 2^15 houdt een inlog op gedeelde hosting onder een
seconde — te meten op Hostinger; de parameters staan in de opgeslagen hash
en kunnen omhoog. Niet gebouwd: controle tegen een lijst gelekte
wachtwoorden (vraagt een lijst of een externe dienst) en wachtwoord vergeten
per mail (een andere eigenaar stelt de toegang opnieuw in).

Nog open: wie mag terugbetalen en tot welk bedrag zonder tweede persoon.

**Eigenaar (via de gebruiker, 2026-11-17):** er is één beheerder. Komt er
een tweede, dan krijgt die **dezelfde rechten** (de rol eigenaar). Daarmee
geen tweede persoon en geen bedraggrens bij terugbetalen: de eigenaar
betaalt terug, met bevestiging van het bedrag (zo gebouwd). De rollen
boekhouder en marketing blijven in de code bestaan, maar worden niet
gebruikt zolang de eigenaar het zo wil. Verworpen: een bedraggrens of een
tweede persoon (er is geen tweede persoon). Alle vragen van D-07 zijn
hiermee beantwoord; `DECIDED` zetten is aan de eigenaar.

**Gebruiker (2026-11-27): eigen productinleidingen**, na de SEO-audit (de
productteksten zijn letterlijk die van BigBuy). Gebouwd: `/beheer/productteksten`
met een nieuw recht "productteksten" (`docs/BEHEER.md` § Productteksten,
migratie 0014). Uitwerking door Claude, te bevestigen: het recht hoort alleen
bij de rol eigenaar — de rol marketing is hier "kortingen, beoordelingen,
statistieken", en die verruimen is aan de eigenaar; hoogstens 600 tekens per
taal; de inleiding staat open onder de productnaam en gaat vóór de tekst van
BigBuy in de meta description en de markering.

**Gebruiker (2026-12-08): eigen productnaam**, na de inhoudsaudit (namen als
"Koffer" voor een papieren opbergzak). Gebouwd in hetzelfde scherm, per taal,
migratie 0015 (`docs/BEHEER.md` § Productteksten). Uitwerking door Claude,
te bevestigen:
- de naam geldt overal, ook voor het adres; het oude adres stuurt door met
  een 308;
- hoogstens 120 tekens;
- leeg betekent de naam van BigBuy;
- een geplaatste bestelling houdt de naam van dat moment.

Er is geen eigen naam voor de omschrijving: die blijft van BigBuy.

**Gebruiker (2026-11-24): herstel zonder tweede eigenaar.** De enige
eigenaar was wachtwoord, app en herstelcodes kwijt; "toegang opnieuw
instellen" kan alleen een andere eigenaar. Gebouwd: `pnpm admin:herstel`
(`recoverOwner` in `src/lib/admin/auth.ts`), door de eigenaar zelf gedraaid
met de live databasegegevens. Het wist de inloggegevens van het actieve
eigenaarsaccount met dat mailadres en geeft een uitnodigingslink (48 uur, één
keer) die alleen in de terminal staat; in het logboek als "herstelscript".
Niet bereikbaar via de site: wie het kan draaien, heeft de database al.
Verworpen: rijen verwijderen om de opzetpagina te heropenen (het account hangt
aan logboek en bestellingen), en "wachtwoord vergeten" per mail (dan is de
mailbox de sleutel tot het paneel; kan later als aparte keuze).

---

## D-08 · Kortingen en acties

- **Status:** DECIDED
- **Depends on:** D-03
- **Decided:** 2026-11-02

Regels en rekenvolgorde: `docs/PRIJZEN.md`. De "van"-prijs vraagt een
prijsgeschiedenis die loopt vóór een actie begint — begin vroeg met meten.

**Te beantwoorden:** niveau van acties (artikel, groep, soort); komen er
kortingscodes; "één keer per klant" op welke sleutel.

**Antwoord (gebruiker, 2026-11-02):**

- **Acties** op een hoofdcategorie, een subcategorie of een los artikel, met
  een percentage en een looptijd. Twee acties op één artikel: de hoogste
  wint, niet stapelen (`docs/PRIJZEN.md` § 2). De ondergrens (D-16) begrenst
  per artikel, en het paneel zegt waar dat gebeurt.
- **Kortingscodes: ja**, met percentage, minimumbedrag, looptijd en een
  maximum aantal keer; **"één keer per klant" hangt aan het mailadres**,
  opgeslagen als hash, met een unieke sleutel; afgetekend pas na de betaling
  (`docs/PRIJZEN.md` § 3).

Verworpen: alleen categorie en subcategorie (zonder losse artikelen); codes
zonder "één keer per klant"; nog geen acties of codes. Bevestigd door de
gebruiker (2026-11-02).

**Gebouwd (2026-11-02): de acties**, in `/beheer/kortingen`; de winkel toont
het toegepaste percentage; de bestelregel bewaart de prijs vóór de actie en
de actie zelf; de prijsgeschiedenis loopt vanaf nu (een rij per wijziging).
**Gebouwd (2026-11-02): de codes**, in `/beheer/kortingen`, de winkelwagen en
het afrekenen, met de verdeling uit D-15 en aftekenen pas na de betaling
(`docs/PRIJZEN.md` § Gebouwd (2026-11-02, D-08, D-15)). Daarbij gekozen als
uitwerking van de regels in `docs/PRIJZEN.md` § 3, te bevestigen: het minimum telt alle artikelen; een
code respecteert de ondergrens per regel; een code die nog niet begonnen is
heet "onbekend"; is een code door een andere betaalde bestelling al
verbruikt, dan gaat de bestelling naar "vraagt aandacht".

---

## D-09 · Retourneren

- **Status:** OPEN
- **Depends on:** D-05

Wettelijke kaders en stroom: `docs/RETOUREN.md`.

**Te beantwoorden:** hoe een klant aanmeldt; wie de retourzending betaalt bij
een fout van de winkel; terugbetalen na ontvangst of na verzendbewijs;
waardevermindering ja/nee en hoe vastgesteld.

**Gegeven (2026-10-10):** BigBuy neemt een artikel in perfecte staat niet
terug; een fabrieksfout gaat via de winkel en wordt na weken op het tegoed
terugbetaald (`docs/api/LEVERANCIER.md` § 10, `GEDOCUMENTEERD`). Herroepingen
komen dus bij de winkel binnen en kosten het artikel — dat hoort ook in de
kostprijs (D-16). **Retouradres** (eigenaar, 2026-10-10): voorlopig
Thaliastraat 267, 6846 XX Arnhem, het woon- en bedrijfsadres.

**Eigenaar (2026-10-12):** komt een retour binnen, dan beoordeelt de
beheerder het product en kiest in het paneel **akkoord** of **niet
akkoord**. Bij akkoord volgt de terugbetaling met één knop (met bevestiging van het
bedrag); bij niet akkoord een reden. Nog open: hoe een klant aanmeldt, wie de
retourzending betaalt, waardevermindering.

**Eigenaar (2026-10-13):**

- **Aanmelden** met een retourformulier op de site: de klant geeft het
  mailadres van de bestelling en het **factuurnummer**, krijgt dan de
  artikelen te zien, vinkt aan wat terug gaat en kiest per artikel een reden.
  De reden is verplicht, met als keuze ook "geen reden nodig": bij herroeping
  hoeft de klant geen reden te geven (`WETTELIJK`, BW 6:230o, te bevestigen).
  Redenen: geen reden (herroeping), verkeerd geleverd, beschadigd aangekomen,
  defect.
- **Retourlabel:** de klant krijgt een retourlabel bij de bestelling; BigBuy
  stopt het in het pakket. De winkel betaalt de retourzending dus altijd. Of
  en hoe BigBuy dat doet is nog niet bevestigd (`AANNAME`, vraag 24 in
  `docs/api/VRAGEN.md`). Het retouradres staat ook op de retourpagina, voor
  wie het label kwijt is.
- **Waardevermindering:** mag; de beheerder kiest bij akkoord zelf het hele
  bedrag of een deel, met een reden. Nooit meer dan het berekende maximum.
- **Termijn:** eerst de verzendstatus van BigBuy ophalen (tracking); herroepen
  kan tot 14 dagen na aflevering. Bij verkeerd geleverd, beschadigd of defect
  geldt die termijn niet (wettelijke garantie); de beheerder beoordeelt.

**Uitwerking (2026-10-13), te bevestigen:** het maximum is de prijs van de
teruggestuurde stuks plus verzendkosten volgens `docs/RETOUREN.md`: de gewone
verzendkosten gaan alleen mee terug als daarmee de hele bestelling terug is;
de eigen verzendkosten van een groot artikel (D-13) gaan per stuk mee terug
bij een fout van de winkel, of als de hele bestelling terug is. Herroepen kan
al vóór aflevering (de wet laat dat toe); zolang de aflevering niet bekend is,
blijft het formulier open. Een retour kan vanaf het moment dat er een factuur
is (na het annuleervenster). Bij de terugbetaling volgt een creditnota voor de
teruggestuurde artikelen; een waardevermindering staat er als eigen regel op.

**BigBuy (2026-10-22, vraag 16):** verzendkosten heen en terug worden nooit
terugbetaald, ook niet bij een defect; zijn ze hoger dan de waarde van het
artikel, dan geen terugbetaling. Geweigerd pakket: terugbetaling na ontvangst,
met aftrek per geval. Defect: via Returns, op het tegoed. Gevolg: bij elke
herroeping draagt WonZo het artikel én de verzendkosten (de klant krijgt ze
wettelijk terug), en bij een defect de verzendkosten — hoort in het
retourrisico van D-16. Het retourlabel (vraag 24) is nog niet beantwoord.

**Gebouwd (2026-10-13):** `src/lib/returns/`, `/retour` en `/beheer/retouren`,
de verzendstatus via `src/lib/orders/tracking.ts`; zie `docs/RETOUREN.md`.

---

## D-10 · Privacy en cookies

- **Status:** BLOCKED
- **Depends on:** D-01, D-05, D-18

Werkwijze en dataflows: `docs/PRIVACY.md`.

**Te beantwoorden:** bewaartermijnen per gegeven; komt er analytics en zo ja
welke soort; is er een toestemmingsbanner nodig; wie bevestigt de
privacyverklaring juridisch.

**Eigenaar (2026-10-15):** statistieken komen er, privacyvriendelijk: **een
eigen telling op de server** — paginabezoeken per pagina per dag, zonder
cookies, zonder IP-adres op te slaan, zonder derde partij of extra pakket, te
zien in het paneel. Daarmee is er geen toestemmingsbanner nodig (`WETTELIJK`:
Telecommunicatiewet art. 11.7a raakt alleen opslag op het apparaat; te
bevestigen). Verworpen: Plausible (een script van een derde in de browser, een
account en verwerkersovereenkomst) en Google Analytics (banner met toestemming
vooraf). De servers van Hostinger staan in **Nederland** (opgave eigenaar,
2026-10-15): geen doorgifte buiten de EER voor hosting en mail. De verkoper is
een **eenmanszaak** (R.M.A. Marketing). Status blijft BLOCKED tot D-18; de
bewaartermijnen (D-24) en de juridische bevestiging staan nog open.

---

## D-11 · Marketingmail

- **Status:** OPEN
- **Depends on:** —

Transactiemail mag zonder toestemming vooraf, een aanbiedingsmail niet
(`WETTELIJK`, te bevestigen). Adressen verzamelen "voor later" kan niet.

**Te beantwoorden:** komt er een nieuwsbrief; hoe wordt toestemming
vastgelegd; aparte verzendende mailbox.

---

## D-12 · Beoordelingen

- **Status:** OPEN
- **Depends on:** —

Selectief publiceren is een oneerlijke handelspraktijk (`WETTELIJK`, te
bevestigen). Uitnodiging per bestelling met een token; verbergen alleen met
reden; geen sterrengemiddelde in de markering zonder echte beoordelingen.

**Te beantwoorden:** komen ze er; eigen systeem of een dienst.

**Eigenaar (2026-10-15): ze komen er, nu al** (in afwijking van "later" in
D-35), als **eigen systeem** — geen dienst, geen script van een derde in de
browser. De klant beoordeelt **de winkel én de artikelen** die hij kocht (1
tot 5 sterren en een tekst), via een link die alleen bij zijn bestelling hoort.
**7 dagen na de aflevering** één uitnodiging per mail, met een **afmeldlink**
(laten bevestigen door de adviseur: een uitnodiging kan als reclame gelden).
Een beoordeling verschijnt meteen; verbergen alleen met een reden, in het
logboek; de beheerder kan antwoorden. Verworpen: een dienst als Kiyoh of
Trustpilot (kosten, een derde in de browser), alleen met een vinkje bij het
afrekenen (veel minder reacties), alleen een link zonder mail.

**Uitwerking (2026-10-15), te bevestigen:** geen uitnodiging voor een
bestelling met een retour die niet is afgewezen; afmelden geldt voor het
mailadres (bewaard als hash, niet als adres); de klant kiest zelf de naam
waaronder de beoordeling staat (leeg: "Klant"); in de markering voor
zoekmachines geen sterren zolang dat niet apart gekozen is.

---

## D-13 · Verzending

- **Status:** DECIDED
- **Depends on:** D-01
- **Decided:** 2026-10-05

**Verzendkosten voor de klant** (eigenaar, 2026-10-05):

1. **€ 5,95** voor het gewone pakket onder de grens.
2. **Gratis vanaf € 50** (het hele subtotaal incl. btw; precies € 50 is
   gratis).
3. **Grote artikelen** — een artikel dat BigBuy los meer dan **€ 15** kost om
   te verzenden — hebben **eigen verzendkosten per stuk**: het bedrag dat
   BigBuy rekent, op de productpagina vóór de knop, en nooit gratis. In de
   meting 81 van de 381 artikelen (meubels, tuinmeubels, wat sport).

Eén regel in `src/lib/pricing/shipping.ts`, gebruikt door productpagina en
winkelwagen, straks ook door checkout en bestelling. Een artikel waarvan de
verzendkosten niet bekend zijn, komt niet in de winkel: ze moeten vóór het
bestellen te zien zijn (selectieregel, `src/lib/catalog/selection.ts`).

**Waarom dit en niet het alternatief.** Gemeten (`docs/api/LEVERANCIER.md`
§ 10, `docs/ONDERZOEK.md` § 8): BigBuy rekent per pakket op gewicht —
minimaal € 8,58, vijf kleine artikelen samen € 13,81 — maar een meubel los
€ 64 tot € 273. Een grens van € 50 is daardoor betaalbaar voor kleine
artikelen, en ligt in lijn met woonwinkels (Xenos € 45, fonQ € 50). Verworpen:
één grens voor alles (verlies op elk groot artikel); altijd de echte kosten
doorberekenen (€ 8,58 of meer schrikt af, en een grens kan dan niet);
verzending in de prijs (maakt kleine artikelen duur; hoort bij D-03). Onder
de grens betaalt WonZo per klein pakket € 2,63 bij (€ 8,58 − € 5,95).

`AANNAME`: het bedrag van BigBuy wordt bij grote artikelen doorgerekend zoals
het is; of het incl. of excl. btw is, is niet gemeten (zelfde vraag als bij
de adviesprijs; `docs/api/VRAGEN.md` vraag 2). Niet gemeten: of twee grote
artikelen samen goedkoper gaan dan per stuk — per stuk is de veilige kant.

**Vervoerder (gebruiker, 2026-12-07):** per bestelling **de goedkoopste
vervoerder mét bewijs van aflevering** die BigBuy voor dat pakket en adres
aanbiedt (`POST /rest/shipping/orders`). Aanleiding: de eerste echte
bestelling werd geweigerd zonder vervoerder (`GEMETEN` 2026-12-07,
`docs/api/LEVERANCIER.md` § 10). Zo rekent de inkoop met dezelfde soort
vervoerder als de verzendkosten in de winkel (die meting laat vervoerders
zonder bewijs weg), en is "afgeleverd" te volgen voor de bedenktijd (D-09).
Verworpen: altijd de goedkoopste, ook zonder bewijs van aflevering; een vaste
vervoerder. Gebouwd in `src/lib/catalog/bigbuy/ordering.ts` (`pickCarrier`).

**Nog open binnen deze beslissing:** bestelling uit meerdere bronnen; na hoeveel dagen een zending als afgeleverd
geldt zonder melding; btw op verzendkosten (D-15).

**Levertijd** (`WETTELIJK`: ACM, `docs/ONDERZOEK.md`): als bereik met het land
van verzending op kaart, productpagina, winkelwagen, afrekenen en
bevestiging. In de code (`src/lib/catalog/delivery.ts`): transport 3–5
werkdagen bovenop de verwerkingstijd, en "verzonden vanuit Spanje" — beide
`AANNAME`, op één plek, te vervangen door de gekozen vervoerdersdienst en het
gemeten magazijnland.

**Land van verzending (eigenaar, via de gebruiker, 2026-11-16):** niet bij
het artikel. "Verzonden vanuit Spanje" staat niet meer op productpagina,
winkelwagen, afrekenen en statuspagina; het land staat alleen op "Zo werkt
WonZo" (gelinkt in de voettekst van elke pagina), uit dezelfde waarde
(`SHIPS_FROM`). De levertijd als bereik blijft overal. Wat de ACM vraagt
(nagelezen 2026-11-16, acm.nl, 22-02-2024): aangeven uit welk land de
producten komen, "duidelijk en makkelijk te vinden" op de website — een vaste
plek per artikel noemt het bericht niet, en het maakt geen onderscheid tussen
binnen en buiten de EU. `AANNAME` dat één vindbare pagina daaraan voldoet:
voorleggen aan de adviseur (D-34, D-36). Verworpen: het land bij elk artikel
houden (de eerdere uitwerking hierboven).

---

## D-14 · Valuta en markten

- **Status:** DECIDED
- **Depends on:** —
- **Decided:** 2026-10-05

Eén valuta: **euro (EUR)**. Eén markt: **Nederland**, met de Nederlandse
btw-tarieven en regels. Geen prijzen per markt. De Engelstalige pagina's
(D-32) veranderen de markt niet: dezelfde prijzen, in euro, in Nederlandse
notatie.

Het geldmodel draagt de valuta toch op elk bedrag (`.claude/rules/geld.md`):
dat kost niets en houdt een tweede valuta later mogelijk zonder datamigratie.

**Waarom dit en niet het alternatief.** Opgave van de eigenaar: Nederlandse
markt, valuta euro. Verworpen: verkopen in meerdere landen of valuta — dat
brengt btw-tarieven en regels per land mee waar nu geen vraag naar is.

---

## D-15 · Btw-berekening, afronding en kortingsverdeling

- **Status:** OPEN
- **Depends on:** —

**Eigenaar (2026-10-12), te bevestigen door de boekhouder:** **btw per
product**, en dan het totaal inclusief en exclusief btw — naar het voorbeeld
van een aangeleverde factuur. Uitgewerkt (`src/lib/pricing/vat.ts`): de
btw gaat uit het regeltotaal incl. btw (de bron is bruto), één keer
afgerond, half naar boven: excl. = afronden(incl × 10 000 / (10 000 +
tarief)). Per regeltotaal, niet per stuk × aantal (4 × € 2,97 = € 11,88 incl.
→ € 9,82 excl., niet € 9,80). Verzendkosten krijgen het tarief van de
artikelen. Dezelfde functie voor bevestigingsmail en factuur. Nog open:
**verzendkosten bij twee tarieven** (zo'n factuur wordt geweigerd, niet
geraden), de verdeling van een orderkorting (D-08), en de weergave in
winkelwagen en afrekenscherm.

Laten bevestigen door de boekhouder; daarna één functie overal.

**Verdeling van een kortingscode (gebruiker, 2026-11-02):** proportioneel
naar het regeltotaal incl. btw van de regels waarop de code geldt, elk
aandeel naar beneden afgerond; de resterende centen gaan één voor één naar
de regels met de grootste rest, bij gelijke rest naar de eerste regel
(volgorde van de bestelling). De verdeling gebeurt vóór de btw, en de btw
gaat daarna uit het regeltotaal min het aandeel. Verworpen: de hele rest op
de eerste of de duurste regel. De status blijft OPEN: de boekhouder bevestigt
de rekenwijze nog, en de verzendkosten bij twee tarieven staan open.

**Tot deze beslissing** (eigenaar, 2026-10-05): de winkelwagen toont
"Prijzen inclusief btw" zonder apart btw-bedrag. `docs/SCHERMEN.md` vraagt
het btw-bedrag in het totaal; dat komt erbij zodra de rekenwijze vastligt.

**Te beantwoorden:** btw per regel of per tarief over het totaal; afronding
(half-up, bankers); verdeling van een orderkorting (proportioneel, methode voor
de rest); btw op verzendkosten bij gemengde tarieven.

---

## D-16 · Kostprijs (landedCost) en ondergrens

- **Status:** DECIDED
- **Depends on:** D-01
- **Decided:** 2026-11-02

Tot deze beslissing is `landedCost = supplierCost` een benoemde aanname.

**Te beantwoorden:** wat telt mee in de kostprijs (inkomende verzending,
betaalkosten per transactie, toeslagen, retourrisico); per artikel of als
opslag; wat de ondergrens voor acties is.

**Antwoord (gebruiker, 2026-11-02):** de kostprijs is de **inkoopprijs plus
de betaalkosten**: een vast bedrag per stuk, exclusief btw, dat de eigenaar
in het paneel instelt (Mollie: iDEAL € 0,32, kaart 1,80 % + € 0,25, D-05).
De ondergrens is die kostprijs plus btw. Verworpen: het verzendverlies op
een klein pakket meetellen, en een opslag voor retourrisico — allebei
voorgesteld, niet gekozen. Bevestigd door de gebruiker (2026-11-02).
Gevolg: `landedCost = supplierCost + betaalkosten`, niet langer een
aanname; een verzendverlies of retour blijft dus buiten de ondergrens, en
een actie kan dat verlies niet goedmaken.

---

## D-17 · CI/CD, testtools en omgevingen

- **Status:** OPEN
- **Depends on:** D-00

Architectuur: `docs/CI_CD.md`; teststrategie: `docs/TESTEN.md`.

**Besloten deel** (eigenaar, 2026-10-05): **Vitest** voor unit- en
integratietests, **Playwright** voor de browsertests (vanaf de checkout).

**Gebruiker (2026-12-12, WZ-1):** Playwright en `@axe-core/playwright` worden
nu toegevoegd, voor een trechtertest en een axe-check op de winkelpagina's
(`docs/requirements/WZ-1_ui-ux-toegankelijkheid.md`). De versies worden vóór
de installatie voorgelegd. **Gekozen (gebruiker, 2026-12-12):** `@playwright/test`
1.65.2 (niet de twee dagen oude 1.66.0) en `@axe-core/playwright` 4.14.1, als
dev-dependency, met Chromium via `pnpm exec playwright install chromium`.

**Te beantwoorden:** CI-platform; komt er een staging; hoe wordt
productie-uitrol goedgekeurd.

---

## D-18 · Observability-tooling

- **Status:** OPEN
- **Depends on:** D-00

Eisen: `docs/OBSERVABILITY.md`.

**Te beantwoorden:** waar logs heen gaan en hoe lang; error tracking; uptime-
monitor; wie alerts ontvangt.

---

## D-19 · Backup- en hersteldoelen

- **Status:** OPEN
- **Depends on:** D-06

Eisen en plaatshouders: `docs/DISASTER_RECOVERY.md`.

**Te beantwoorden:** RPO, RTO, backupfrequentie, retentie, offsite-locatie,
interval van de restoretest, incident-eigenaar.

---

## D-20 · Toegankelijkheid: juridische toepasselijkheid

- **Status:** OPEN
- **Depends on:** —

Het technische doel staat vast (D-28). Deze vraag gaat over de wet:
`docs/ACCESSIBILITY.md`.

**Te beantwoorden:** valt de winkel onder de European Accessibility Act of een
vrijstelling; is een toegankelijkheidsverklaring nodig.

---

## D-21 · Factuurbeleid

- **Status:** OPEN
- **Depends on:** —

Laten bevestigen door de boekhouder (`docs/FACTUUR.md`).

**Te beantwoorden:** altijd een factuur, ook voor consumenten; nummerformaat;
aparte reeks voor creditnota's; PDF opslaan of regenereren; kan de gekozen
PDF-bibliotheek getagde, deterministische PDF's maken (meten).

**Antwoorden van de eigenaar (2026-10-10), te bevestigen door de boekhouder:**

- **Altijd een factuur**, ook voor consumenten.
- **Nummer per jaar: `2026-00001`**; creditnota's in een eigen reeks
  **`C2026-00001`**, met verwijzing naar de oorspronkelijke factuur.
- **De PDF wordt altijd opgeslagen** bij het maken — een eis van de eigenaar.
  Een factuur verandert nooit, ook niet als het ontwerp later wijzigt.
- KvK-nummer 42126738 (R.M.A. Marketing) staat al in `src/lib/company.ts`;
  **btw-nummer NL005516835B45** (eigenaar, 2026-10-12) ook.
- **PDF-bibliotheek** mag worden toegevoegd (eigenaar, 2026-10-12): pdfkit
  0.20.2 — getagde PDF's (pdf-lib kan dat niet), deterministisch gemeten
  2026-10-12. Lettertype DM Sans uit `googlefonts/dm-fonts` (OFL, toestemming
  eigenaar 2026-10-12).
- **Gebouwd (2026-10-12):** de PDF wordt bij het maken in de database
  opgeslagen (`invoices.pdf`) en nooit meer gewijzigd; een annulering na
  facturering geeft een creditnota. Opbouw naar het voorbeeld van de eigenaar.

- **Wanneer:** direct na de betaling een orderbevestiging met het
  ordernummer; de factuur pas als het annuleervenster van 30 minuten (D-04)
  dicht is en de bestelling naar BigBuy gaat. Zo vraagt annuleren binnen het
  venster nooit een creditnota.

---

## D-22 · Voorraad, reservering en geldigheid van de snapshot

- **Status:** OPEN
- **Depends on:** D-01

Bij dropship ligt de voorraad bij de leverancier en is lokaal reserveren
beperkt zinvol.

**Te beantwoorden:** wordt voorraad gereserveerd bij het afrekenen; mag er
besteld worden bij onbekende voorraad; hoe lang is een bevroren snapshot
betaalbaar.

**Eigenaar (via de gebruiker, 2026-11-17): prijs en artikelen worden
maximaal 30 minuten vastgehouden, vanaf het afrekenen** ("Bestellen en
betalen": daar wordt de bestelling met de snapshot gemaakt). Binnen die 30
minuten betaalt de klant de vastgezette prijs; daarna vervalt de bestelling
en is een nieuwe nodig. **De winkelwagen zegt dat duidelijk vooraf**, bij de
knop naar afrekenen. Verworpen: de 30 minuten laten lopen vanaf de
winkelwagen (vraagt een winkelwagen op de server; de winkelwagen staat in de
browser, fase 2), en de huidige 60 minuten.

Uitwerking, te bevestigen: "artikelen vasthouden" betekent bij dropship dat
de stuks in een onbetaalde bestelling binnen die 30 minuten van de getoonde
voorraad afgaan, zodat twee klanten niet hetzelfde laatste stuk kopen. Bij
BigBuy wordt niets gereserveerd (dat kan de API niet). Gevolg voor Mollie
(D-05): een kaartbetaling mag 30 minuten duren; is die laat gestart, dan kan
ze na de 30 minuten slagen. Dat valt onder de te late betaling van D-07
(vastgelegd als betaald, "vraagt aandacht", de eigenaar betaalt terug of
zet door). Voorstel: in de laatste minuten geen nieuwe betaling meer
starten — keuze voor de eigenaar.

**Gebouwd (2026-11-17):** de geldigheid is 30 minuten (`SNAPSHOT_VALID_MS`
in `src/lib/orders/states.ts`; daaruit volgen `snapshot_expires_at`, de
geplande taak die verlopen bestellingen annuleert, en de teksten); de
winkelwagen zegt het bij de knop naar afrekenen, en de statuspagina van een
verlopen bestelling noemt dezelfde 30 minuten. **Niet gebouwd, wacht op
bevestiging:** het vasthouden van de voorraad (de uitwerking hierboven) — dat
vraagt een vergrendeling per artikel bij het afrekenen. Nog open: mag er
besteld worden bij onbekende voorraad; geen nieuwe betaling in de laatste
minuten (voorstel).

---

## D-23 · Klantaccounts

- **Status:** OPEN
- **Depends on:** —

Afrekenen zonder account is het uitgangspunt (`docs/SCHERMEN.md`). Een account
voegt wachtwoorden, sessies en herstel voor klanten toe.

**Te beantwoorden:** komen er klantaccounts; zo ja, met welke authenticatie.

---

## D-24 · Bewaartermijnen

- **Status:** OPEN
- **Depends on:** —

**Te beantwoorden:** prijsgeschiedenis (minimaal de referentieperiode plus
marge, of langer als bewijs); auditlog; provider-events; applicatielogs; IP-
adressen in logs.

---

## D-25 · Bedrijfsstaat alleen in een database met transacties

- **Status:** DECIDED
- **Depends on:** —
- **Decided:** 2026-10-01

Bestellingen, betalingen, terugbetalingen, factuurnummers, sessies,
reserveringen, idempotentiesleutels en audit staan in een database met
transacties — nooit op het filesystem (`.claude/rules/database.md`).

**Waarom dit en niet het alternatief.** De eerdere tekst stelde "begin met
JSON-bestanden, stap over bij de eerste teller". Verworpen op instructie van de
eigenaar: een deploy die naar een nieuwe map kopieert, een tweede proces of
een crash halverwege een schrijfactie kan bedrijfsstaat stil breken, en de
overstap later is een migratie van live data. De database zelf kiezen blijft
D-06.

---

## D-26 · Geautomatiseerd testen is de norm

- **Status:** DECIDED
- **Depends on:** —
- **Decided:** 2026-10-01

Bedrijfskritieke logica heeft unit-, integratie-, security- en E2E-tests
(`docs/TESTEN.md`). Handmatige controle vult aan.

**Waarom dit en niet het alternatief.** De eerdere tekst koos "geen
testrunner, controlescripts en echte doorlopen". Verworpen op instructie van de
eigenaar: geld, state machines, idempotentie en autorisatie zijn precies de
fouten die je met kijken niet vindt. De controlescripts blijven, als
aanvulling. Welke tools: D-17.

---

## D-27 · Volgorde bij geldbewegingen: intent eerst

- **Status:** DECIDED
- **Depends on:** —
- **Decided:** 2026-10-01

Een order (`PENDING_PAYMENT`) of terugbetaling (`REQUESTED`) wordt met een
idempotentiesleutel vastgelegd vóór de call naar de provider; de uitkomst
wordt pas geschreven na bevestiging van de provider; reconciliatie herstelt
afwijkingen (`docs/PAYMENTS.md`).

**Waarom dit en niet het alternatief.** De eerdere regel "betaaldienst eerst,
database daarna" voorkwam terecht een terugbetaling die als geslaagd in de
boeken staat zonder geld, maar liet bij een crash ná de provider-call geen
spoor achter, en paste niet op betalingen (een betaling zonder bestaande order).
Intent-first behoudt de bedoeling — nooit "geslaagd" vóór de provider het
bevestigt — en voegt het spoor toe. Opgelost als logisch gevolg van de
bestaande regels en de instructie van de eigenaar.

---

## D-28 · Technisch toegankelijkheidsdoel: WCAG 2.2 AA

- **Status:** DECIDED
- **Depends on:** —
- **Decided:** 2026-10-01

WCAG 2.2 niveau AA is het technische doel voor winkel, beheer, mail en PDF
(`docs/ACCESSIBILITY.md`), los van de juridische vraag (D-20).

**Waarom dit en niet het alternatief.** Een lager doel (A, of alleen "best
effort") laat juist de checkout-problemen staan die klanten kosten; een hoger
(AAA) is voor een winkel niet haalbaar over de hele linie. Instructie van de
eigenaar.

---

## D-29 · Maildienst voor transactiemail

- **Status:** DECIDED
- **Depends on:** —
- **Decided:** 2026-10-12

**Besloten (eigenaar, 2026-10-12): de mail van de hosting (Hostinger)**, met
een afzender op `wonzo.nl`. Geen aparte maildienst. Te meten bij het bouwen:
de SMTP-gegevens en -limieten van Hostinger, of SPF/DKIM/DMARC goed staan,
of de server een message-id teruggeeft, en waar Hostinger de mail verwerkt
(`docs/PRIVACY.md`). Voor SMTP is een bibliotheek nodig: die wordt eerst
gevraagd.

**Gebouwd (2026-10-12):** nodemailer 10.0.11 (toestemming eigenaar
2026-10-12; zonder native onderdelen, eigen types; bewust niet de twee dagen
oude 10.1.0). Verzending via de outbox, minstens één keer; het kenmerk van de
server wordt bewaard (`outbox.message_id`). Buiten productie gaat mail alleen
naar `MAIL_REDIRECT_TO`.

Er was geen beslissing over de dienst die bevestigingen, verzendberichten en
beheerdersmeldingen verstuurt; `.env.example` ging stil uit van SMTP. Eisen:
`docs/MAIL.md` (SPF/DKIM/DMARC, afzender op het eigen domein, outbox).

**Te beantwoorden:** welke dienst; SMTP of API; waar de dienst de gegevens
verwerkt (`<<MAIL_LOCATIE>>`, `docs/PRIVACY.md`) en zijn rol onder de AVG;
geeft hij een message-id terug (`docs/IDEMPOTENCY.md` § Mail); aparte afzender
voor marketing als D-11 die toestaat.

---

## D-30 · Correcties in de set bij de start van WonZo

- **Status:** DECIDED
- **Depends on:** —
- **Decided:** 2026-10-04

Bij de inventaris van de set kwamen tegenstrijdigheden en gaten naar boven. De
eigenaar heeft de voorgestelde oplossingen goedgekeurd:

1. **Mislukte laatste betaling → order `PAYMENT_FAILED`.** `docs/PAYMENTS.md`
   § Reconciliatie en `docs/CHECKLIST.md` aangepast aan
   `docs/STATE_MACHINES.md`, de hogere autoriteit.
2. **Payment `CREATED → PENDING/PAID`** via provider of reconciliatie
   toegevoegd aan `docs/STATE_MACHINES.md`, zodat een betaling waarvan het
   `providerPaymentId` nooit is opgeslagen toch verwerkt kan worden.
3. **Retour na mislukte refund** gaat terug naar de status waar hij vandaan
   kwam (`RECEIVED` of `REQUESTED`), niet altijd naar `RECEIVED`.
4. **Technisch toegankelijkheidsdoel** verwijst in `docs/ACCESSIBILITY.md`
   naar D-28; D-20 gaat alleen over de wet.
5. **Mock en fixtures** staan als één set onder `src/lib/catalog/fixtures/`,
   niet onder `tests/`: de mock draait ook in productie zonder token.
6. **Beleidswaarden in `.env.example`** leeggemaakt (marge, adviesprijs,
   SMTP-poort) tot D-03, D-16 en D-29 beslist zijn.
7. **Maildienst** als eigen beslissing toegevoegd (D-29); de beslisgrafiek
   aangevuld; de framework- en databaseaannames bij D-00 en D-06 opgesomd.

**Waarom dit en niet het alternatief.** Het alternatief was elk conflict laten
staan tot het in code zou opduiken. Dan kiest de eerste implementatie
willekeurig een kant, en dat is precies wat het conflictprotocol
(`docs/AUTHORITY.md`) moet voorkomen. Bij 1 won de hogere autoriteit; bij 2, 3
en 5 was de oplossing een logisch gevolg van de bestaande architectuur.

**Wat er niet in zit:** geen keuze voor framework, database of maildienst —
die blijven D-00, D-06 en D-29.

Bevestigd door de eigenaar op 2026-10-05.

---

## D-31 · Catalogus synchroniseren

- **Status:** DECIDED
- **Depends on:** D-01, D-06
- **Decided:** 2026-10-06

BigBuy staat het niet toe de catalogus per paginaweergave op te vragen:
productlijsten, prijzen en voorraad 10 keer per uur, één artikel 1 keer per
5 seconden, voor de hele winkel (`GEDOCUMENTEERD`,
`docs/api/LEVERANCIER.md` § Rate limits). Er is ook geen zoek-endpoint. De
winkel werkt daarom op een eigen, periodiek bijgewerkte kopie van de
catalogus.

Dit raakt, en wordt na deze beslissing daar verwerkt:
`.claude/rules/catalogus.md` § Caching — prijs en voorraad in de checkout
"niet gecachet" —, `docs/SUPPLIER_RESILIENCE.md` (stale-beleid, retries in de
checkout), `CLAUDE.md` § Bouwvolgorde — de echte catalogus in fase 3, de
database pas in fase 4 — en D-22 (geldigheid van de snapshot).

**Te beantwoorden:** welke lijst hoe vaak binnenhalen, binnen de limieten;
waar de kopie staat (database, of een reproduceerbaar cachebestand — dat staat
`.claude/rules/database.md` toe); hoe de checkout prijs en voorraad vers
controleert (`POST /rest/order/check`, 1 per seconde voor de hele bestelling,
of per artikel, 1 per 5 seconden); wat er gebeurt als die controle de limiet
raakt; hoe oud een getoonde prijs of voorraad mag zijn; zoeken en filteren op
de eigen kopie.

**Besloten (eigenaar, 2026-10-06):**

- **De kopie staat in de database** (D-06), niet in een bestand. Daarom komt
  de basis van fase 4 (verbinding, migraties) vóór fase 3.
- **Verversen:** de hele catalogus één keer per nacht; de voorraad elke 2 uur.
  Sneller kan niet binnen de limieten: één ronde voor de vier groepen is
  12 pagina's producten, 11 pagina's voorraad en 24 pagina's namen (NL en
  EN), bij 10 (namen 24) per uur (`GEMETEN` 2026-10-05, verkenning).
  GPSR-gegevens alleen voor nieuwe artikelen (1 per 5 s). Bij het afrekenen
  wordt de voorraad nog eens live gecontroleerd (fase 5).
- **Productfoto's** lopen via het eigen domein, verkleind per scherm (de
  beeldbewerker van Next.js met `sharp`); in de database staan alleen de
  adressen, niet de foto's zelf. De verkleinde foto's zijn een cache op de
  server, opnieuw te maken (`.claude/rules/database.md`). Alleen
  `cdnbigbuy.com` is toegestaan als bron (`.claude/rules/beveiliging.md`
  § SSRF).

**Waarom dit en niet het alternatief.** Per paginaweergave opvragen kan niet
(de limieten gelden voor de hele winkel). Foto's rechtstreeks van BigBuy laden
was eenvoudiger, maar dan praat elke bezoeker met een derde partij.

**Gebouwd (fase 3, 2026-10-06):** tabellen in `db/migrations/0001_catalog.sql`;
het verversen in stukjes (`src/lib/catalog/bigbuy/sync.ts`) via
`POST /api/cron/catalog` met `JOB_TOKEN`, lokaal via
`scripts/catalog-sync.mjs`; de limieten per uur worden in de database geteld
(geldt voor de hele winkel). Een ronde gaat in fasen: taxonomie →
producten → foto's, voorraad, namen NL/EN, verzendkosten en merken naast
elkaar → GPSR alleen voor producten die verder verkoopbaar zijn → beoordelen
(de merken stonden eerst vóór de producten en hielden de eerste ronde een uur
op: meer dan 4 pagina's van 1000 bij 4 per uur). De
winkel kiest de bron met `CATALOG_SOURCE` (`mock` of `database`); live blijft
`mock` tot D-03. Database en nepdata gaan door dezelfde vertaling en
selectieregel (test: dezelfde producten).

**Uitleg van een regel** (`docs/AUTHORITY.md`, gemeld aan de eigenaar):
`.claude/rules/catalogus.md` zegt dat leveranciersvelden niet in "de
database" komen. Dat geldt voor de bedrijfstabellen (bestellingen, facturen:
daar alleen `supplierRef` en `supplierOfferId`). De catalogustabellen zijn de
eigen kopie van de adapter, met neutrale kolomnamen, alleen gelezen door
`src/lib/catalog/` en opnieuw op te halen; de rest van de winkel ziet alleen
`Product`.

GEMETEN 2026-10-08 — eerste volledige ronde tegen de echte BigBuy (lokaal,
door de eigenaar, naar de dev-database; ronde 1 en 2 strandden op fouten die
in deze fase zijn verholpen). Duur **5 u 42 min** (07:24–13:06 UTC). In de
vier groepen 51.456 artikelen, waarvan **471 met voorraad** en **341
verkoopbaar** (Wonen 279, Buitenleven 31, Tuin 19, Dieren 12). Van de
artikelen met voorraad vallen er 24 alleen af op ontbrekende GPSR-gegevens,
de andere ongeveer 100 op douanecode, D-36, een elektrisch kenmerk of
verzendkosten (niet per regel gemeten); 8 artikelen waren niet meer bij de
leverancier. De schatting van ongeveer 740 bij D-02 (2026-10-05) was te
hoog; waar het verschil zit is niet gemeten. Een ronde past dus niet in het
nachtvenster van 01–06 uur, en de voorraad wordt tijdens een ronde niet apart
ververst.

GEMETEN 2026-10-08 — de lokale winkel met `CATALOG_SOURCE=database` (in de
browser, door Claude): categorieën, productpagina's, GPSR-blok en
verzendkosten werken (groot artikel per stuk, bijv. € 17,97 en € 129,06);
foto's komen via de beeldbewerker van het eigen domein (lokaal, Windows).
Gezien in de data van BigBuy: sommige Nederlandse namen zijn Zweeds
("Trädgårdsstol", "Solstol"); het adres van InnovaGoods mist postcode, plaats
en land. Waarschuwingen komen als object (naam en groep), niet als tekst.

**Nog open binnen deze beslissing:** hoe oud een getoonde prijs of voorraad
mag zijn voordat de winkel waarschuwt; of de geplande taak op Hostinger elke
minuut mag draaien; of `sharp` op de server werkt (vraagt glibc 2.28, de
server heeft minder dan 2.29 — meten bij de eerste echte foto's).

---

## D-32 · Talen van de winkel

- **Status:** DECIDED
- **Depends on:** —
- **Decided:** 2026-10-05

De winkel is er in het **Nederlands** en het **Engels**.

- Alle klantteksten staan in `messages/` per taal, met dezelfde sleutels; een
  ontbrekende sleutel laat de bouw falen (`.claude/rules/frontend.md`).
- Productnamen en omschrijvingen komen per taal van de leverancier
  (`isoCode`). Dat `nl` en `en` beide bestaan is `GEMETEN` (2026-10-05,
  `docs/api/LEVERANCIER.md` § 9); hoe volledig de vertalingen zijn, nog niet.
- Bedragen in Nederlandse notatie, ook op de Engelse pagina's (D-14).

**Waarom dit en niet het alternatief.** Keuze van de eigenaar. Verworpen:
alleen Nederlands — de eigenaar wil ook Engelstalige klanten in Nederland
bedienen.

**Nederlands is de standaardtaal** (eigenaar, 2026-10-05): wie zonder
taalkeuze binnenkomt, krijgt Nederlands.

**Taal in de URL** (eigenaar, 2026-10-05): Nederlands zonder voorvoegsel
(`wonzo.nl/tuin`), Engels onder `/en` (`wonzo.nl/en/garden`). Paginanamen in
de URL zijn woorden in de taal van de pagina.

**Vertalen** (eigenaar, 2026-10-05): een eigen kleine oplossing zonder extra
pakket. **Alleen de teksten van de winkel zelf** (knoppen, koppen, meldingen)
staan in `messages/`. Productnamen, omschrijvingen en eigenschappen komen per
taal van de leverancier (`isoCode` `nl` of `en`) en worden niet door WonZo
vertaald.

**Nog te beantwoorden binnen deze keuze:** in
welke taal mail, factuur en algemene voorwaarden gaan (de taal van de klant,
of altijd Nederlands — juridische teksten laten bevestigen).

**Eigenaar (2026-10-15):** de juridische teksten (algemene voorwaarden,
privacyverklaring, modelformulier) in het **Nederlands en het Engels**; bij
verschil is de **Nederlandse tekst beslissend**. Mail volgt de taal van de
klant (zo gebouwd); de factuur is Nederlands.

---

## D-33 · Donkere modus

- **Status:** OPEN
- **Depends on:** —

De eerste versie heeft **geen donkere modus** (eigenaar, 2026-10-05); of hij
er later komt, wordt later beslist. De huisstijl kent alleen een licht thema;
het brandbook noemt een donker thema voor het beheer "nog te doen".

Componenten gebruiken toch alleen de semantische tokens uit `docs/BRAND.md`,
zodat een donkere modus later op één plek kan worden toegevoegd.

**Te beantwoorden:** komt er een donkere modus, en voor welk deel (winkel,
beheer); wie levert de kleuren (met een eigen contrasttabel); volgt hij de
systeeminstelling of een schakelaar.

**Antwoord (gebruiker, namens de eigenaar, 2026-11-13): ja, een donker
thema voor de webshop.**

- **Waar:** alleen de winkel; het beheerpaneel blijft licht (D-07).
- **Kiezen:** standaard de instelling van het apparaat, met een knop
  "Donker" in de kop waarmee de klant zelf kiest; die keuze wordt in de
  browser onthouden (`docs/PRIVACY.md`). De knop zegt waar hij heen gaat:
  "Donker" op een lichte pagina, "Licht" op een donkere (gebruiker
  2026-11-13: een knop die altijd "Donker" zei, maakte een donkere pagina
  licht).
- **Kleuren:** voorgesteld door Claude, afgeleid van de huisstijl, met een
  contrasttabel (`docs/BRAND.md` § Donkere modus); **de eigenaar keurt ze
  goed in de browser** voordat het live gaat.

Verworpen: alleen de systeeminstelling (geen eigen keuze), alleen een
schakelaar (de instelling van het apparaat genegeerd), ook het beheerpaneel,
en wachten op kleuren van de eigenaar.

**Gebouwd (2026-11-13, branch `feature/donker-thema`):** elke token is
`light-dark(licht, donker)` in `src/app/globals.css`; `data-theme` op
`<html>` (`src/lib/theme.ts`), gezet vóór de eerste weergave; de knop in
`src/components/layout/ThemeToggle.tsx`. Productfoto's blijven op wit.
Bekeken in de browser (2026-11-13, 375 px en breed): startpagina,
productpagina, winkelwagen, afrekenen, focusring en foutmelding; het
beheerpaneel blijft licht. Blijft OPEN tot de eigenaar de kleuren heeft
goedgekeurd.

---

## D-34 · Wettelijke productinformatie voor elektronica

- **Status:** OPEN
- **Depends on:** —

Vier punten uit `docs/ONDERZOEK.md` die bij elektronica en huishoudelijke
apparaten horen. Alle `WETTELIJK`, te bevestigen door een adviseur.

1. **Energielabel** (Verordening (EU) 2017/1369): label en productkaart bij de
   prijs, klasse ook in lijsten. Verwachting van de eigenaar: BigBuy levert
   dit via de API (`AANNAME` — meten, `docs/api/LEVERANCIER.md` § 8).
2. **Productveiligheid (GPSR,** Verordening (EU) 2023/988 art. 19): fabrikant,
   EU-verantwoordelijke, identificatie en waarschuwingen in het Nederlands bij
   elk product. Verwachting van de eigenaar: BigBuy levert dit via
   `productcompliance` (`AANNAME` — meten).
3. **Oude apparaten innemen (oud voor nieuw):** standpunt van de eigenaar
   (2026-10-05): "we zijn een dropshipping-webshop, dus dit hoeft niet". Dat
   is een `AANNAME`: de gevonden bronnen leggen de plicht bij de verkoper aan
   de consument en noemen webwinkels uitdrukkelijk; een uitzondering voor
   dropshipping is niet gevonden. **Laten bevestigen**; tot dan wordt er
   niets voor gebouwd, op instructie van de eigenaar.
4. **Producentenverantwoordelijkheid (Stichting OPEN):** wie elektrische
   apparaten als eerste op de Nederlandse markt brengt, registreert zich en
   betaalt een afvalbeheerbijdrage. Bij inkoop in Spanje vermoedelijk WonZo;
   de bijdrage hoort dan in de kostprijs (D-16).

**Te beantwoorden:** bevestiging van 3 en 4 door een adviseur; wat BigBuy
werkelijk levert voor 1 en 2 (meting); wat er gebeurt met een artikel waarvan
de verplichte informatie ontbreekt (niet tonen, of niet koopbaar).

---

## D-36 · Registraties en productregels per categorie

- **Status:** DECIDED
- **Depends on:** —
- **Decided:** 2026-10-05

Naast D-34 (elektronica) gelden er per categorie andere regels
(`docs/ONDERZOEK.md` § 7, `WETTELIJK`, te bevestigen): UPV Textiel voor
woningtextiel, UPV Matrassen, voedselcontact en het BPA-verbod voor servies
en drinkflessen, het verbod op wegwerpplastic, persoonlijke
beschermingsmiddelen (zonnebrillen, helmen), en voor de hele winkel
Verpact, de verpakkingsverordening (PPWR), de ontbossingsverordening (EUDR,
vanaf 30-12-2026 voor kleine bedrijven) en REACH artikel 33.

**Besloten door de eigenaar:**

- **Woningtextiel komt later**, niet in de eerste versie — dan is er geen
  registratie voor UPV Textiel nodig om te beginnen.
- **Niet in het assortiment:** matrassen en toppers, wegwerpplastic,
  zonnebrillen en andere persoonlijke beschermingsmiddelen, zwemhulpmiddelen
  en opblaasbaar voor water, messen, alles met een batterij, gasbarbecues,
  ongediertebestrijding en dierenvoer.

Wat blijft voor de hele winkel: Verpact-berekening bijhouden,
EUDR-administratie vanaf 30-12-2026 (hout, papier, houtskool), REACH-vragen
binnen 45 dagen beantwoorden, documenten van de leverancier kunnen opvragen.

**Waarom dit en niet het alternatief.** Zo begint WonZo zonder registratie bij
een producentenorganisatie. Verworpen: woningtextiel nu al meenemen — een
registratie, jaarlijkse rapportage en bijdrage voor een kleine groep
artikelen.

**Nog te bevestigen door een adviseur** (`docs/ONDERZOEK.md` § 7.5): de rol
van WonZo bij levering vanuit Spanje, de EUDR-plichten, en of er inmiddels een
wettelijke leeftijdsgrens voor messen is. Wijkt het advies af, dan wordt deze
beslissing herzien.

---

## D-35 · Inhoud van de eerste versie

- **Status:** DECIDED
- **Depends on:** —
- **Decided:** 2026-10-05

De eerste versie bevat wat het onderzoek (`docs/ONDERZOEK.md` § 3) onder "Eerste versie"
noemt: zoeken op de eigen kopie, hoofdgroepen als beeldtegels, filters met
meervoudige keuze en zichtbare gekozen filters, sorteren op prijs,
populariteit en nieuwste, een productpagina met koopblok (prijs, levertijd als
bereik met land van verzending, verzendkosten, voorraad), winkelwagen met
"nog € X tot gratis verzending", afrekenen zonder account, bevestiging,
statuspagina, retour aanmelden, bedrijfsgegevens en een uitleg "zo werkt
WonZo", in het Nederlands en Engels. De ontwerpregels uit § 4 gelden voor elk
scherm.

**Later**, bewust niet in de eerste versie: klantaccount (D-23),
verlanglijst, vergelijken, achteraf betalen, nieuwsbrief
(D-11), keurmerk. **Bewust niet:** nep-urgentie, pop-ups bij binnenkomst,
automatisch draaiende carrousels, een chatbot die zich als mens voordoet.

**Waarom dit en niet het alternatief.** Akkoord van de eigenaar op het
voorstel uit het onderzoek. Verworpen: alles in één keer — accounts,
beoordelingen en vergelijken maken de eerste versie groter zonder dat iemand
er zonder kan kopen, en een leeg beoordelingssysteem wekt wantrouwen.

---

## D-37 · Uitzondering op `pnpm audit`: braces (alleen ontwikkeltooling)

- **Status:** OPEN
- **Depends on:** —

`pnpm audit` meldt bij de opzet van fase 1 (2026-10-05) één hoge
kwetsbaarheid: `braces` tot en met 3.0.3 (GHSA-vfj7-8cjw-p6xm, gepubliceerd
18-09-2026): een stack overflow bij diep geneste accolade-patronen.
**Er bestaat geen gerepareerde versie** (3.0.3 is de nieuwste), dus een
override kan niet. Het pakket komt alleen binnen via `eslint-config-next`
(lint-tooling, nooit in de winkel), en het lek vraagt om patronen die een
aanvaller aanlevert; hier verwerkt het alleen onze eigen configuratie.

**Voorstel:** de melding accepteren als bekende uitzondering op "`pnpm audit`
schoon" (`CLAUDE.md` § Definition of Done), zolang hij alleen via
ontwikkeltooling binnenkomt; bij elke installatie of upgrade opnieuw
controleren en de uitzondering intrekken zodra er een gerepareerde versie
is. Komt `braces` ooit in een productie-afhankelijkheid, dan vervalt de
uitzondering.

**Antwoord van de eigenaar (2026-10-05): geen uitzondering — wachten tot de
makers een gerepareerde versie uitbrengen.** ESLint blijft (verwijderen is
niet gekozen); tot die versie er is, is "`pnpm audit` schoon" voor deze ene
melding niet gehaald, en dat wordt bij elke oplevering zo gemeld. Bij elke
installatie of upgrade controleren of er een versie boven 3.0.3 is; zo ja:
bijwerken, `pnpm audit` opnieuw, en deze beslissing sluiten.

**Te beantwoorden:** niets meer van de eigenaar; de beslissing sluit zodra de
reparatie er is.

---

## D-38 · Koopgidsen

- **Status:** OPEN
- **Depends on:** —

**Gebruiker (2026-12-08):** vergelijkingspagina's komen er als **koopgids
over het eigen assortiment**, niet als "WonZo vs [winkel]" of "alternatieven
voor [winkel]". Een vergelijking met een andere winkel valt onder
vergelijkende reclame (`WETTELIJK`, BW 6:194a, te bevestigen): elke bewering
moet objectief en controleerbaar zijn, en met een paar honderd artikelen wint
WonZo zo'n vergelijking zelden. De eerste gids: **opslag en organisatie**, in
drie secties (kast en kleding, keuken, manden en blikken). Een tabel over alle
33 artikelen bleek zinloos (koffers, lunchtrommels en vuilniszakken naast
organizers, `GEMETEN` 2026-12-08 op wonzo.nl). Verworpen: een gids met
alleen kast en kleding of alleen de keuken (7 artikelen, een dunne pagina).

**Gebouwd (2026-12-08):** `/gids/opbergen-en-organiseren` en
`/en/guide/storage-and-organising` (`src/lib/guides/`,
`src/components/catalog/GuidePage.tsx`, teksten in `messages/` onder
`guides`). Per sectie een vaste lijst product-id's. Prijs, voorraad,
afmetingen en levertijd komen live uit de catalogus, nooit uit de tekst. Een
artikel dat uit de winkel verdwijnt, valt weg. Houdt een sectie minder dan 2
artikelen over, dan geen tabel maar een link naar de subcategorie. Markering:
`BreadcrumbList` en per sectie een `ItemList`, zonder sterren (D-12). De
gids staat in de sitemap, en de subcategorie linkt ernaar.

Uitwerking door Claude, te bevestigen: de adviesteksten (algemeen
keuzeadvies, geen beweringen over één artikel die niet uit de gegevens
volgen); de keuze van de artikelen per sectie; "Afmetingen" zoals BigBuy ze
geeft (soms die van de verpakking, `AANNAME`). Zoekvolumes van de doelwoorden
("opbergen en organiseren", "kast organiseren", "keuken organiseren") zijn
niet gemeten (`AANNAME`).

**Bevestigd door de gebruiker (2026-12-08):** de adviesteksten, de keuze van
de artikelen per sectie, en de kolom "Afmetingen" zoals BigBuy ze geeft.

**Gebruiker (2026-12-08): de link naar de gids overal waar het kan.**
Gebouwd: in de voettekst (elke winkelpagina), op de startpagina (blok "Hulp
bij kiezen"), op de hoofdcategorie en de subcategorie van de gids, op elke
productpagina uit die subcategorie (onder het koopblok) en in `llms.txt`.
Bewust niet: in de kopnavigatie (die toont alleen categorieën), in
winkelwagen en afrekenen (geen afleiding vóór het betalen), en op de
juridische pagina's.

**Te beantwoorden:** komen er meer gidsen, en voor welke subcategorieën; wie
houdt de lijst met artikelen bij als het assortiment wisselt (nu met de hand
in de code).

---

## D-39 · Technische SEO na de audit van 2026-12-08

- **Status:** OPEN
- **Depends on:** —

**Gebruiker (2026-12-08): "alle mogelijke verbeterpunten implementeren"**
uit `wonzo.nl-audit/TECHNICAL-2026-12-08.md`. Gebouwd, uitwerking door
Claude, te bevestigen:

- **CSP met een nonce per verzoek** (`src/lib/csp.ts`, `src/proxy.ts`):
  scripts alleen met de nonce (`'strict-dynamic'`), `object-src 'none'`,
  `base-uri 'self'`, `form-action` alleen de winkel en Mollie. Volgens
  `.claude/rules/beveiliging.md` eerst als
  **`Content-Security-Policy-Report-Only`**: niets wordt geblokkeerd.
  GEMETEN 2026-12-08 (lokaal, in de browser): geen enkele melding op
  startpagina, categorie, product, winkelwagen, afrekenen en de themaknop;
  het themascript draait met de nonce. **Afdwingen** (één regel,
  `CSP_HEADER`) pas na een periode live zonder meldingen en met een
  browsertest over de checkout (D-17). Stijlen mogen inline (`next/image`
  zet stijlattributen; een stijl voert geen code uit). Niet voor `/beheer`
  en `/api` (de proxy draait daar niet). Alle winkelpagina's renderen per
  verzoek (gemeten in de build), dus elke pagina heeft een eigen nonce.
- **`lastmod` in de sitemap**: per product de laatste zichtbare wijziging:
  naam of omschrijving, verzendkosten, verkoopprijs (`price_history`) en
  eigen inleiding. Niet `catalog_products.updated_at` (elke ronde schrijft
  daar, dus hij verspringt elke nacht) en niet de voorraad (de pagina toont
  alleen "op voorraad"). Foto's hebben geen datum en tellen niet mee.
  Juridische pagina's en de koopgids hebben hun eigen datum, de andere
  pagina's geen. Met de mock-catalogus: geen `lastmod`.
- **Kortere slugs**: hoogstens 60 tekens voor de woorden, afgekapt op een
  heel woord (`SLUG_MAX`, `src/lib/text.ts`), zodat een productadres binnen
  100 tekens blijft (was tot 116; 157 van 592 erboven). Gevolg: de adressen
  van die producten veranderen. Het oude adres stuurt met een 308 door
  (op het id, al zo gebouwd), dus links en de index blijven werken; Google
  neemt de nieuwe adressen over na het opnieuw crawlen.
- **Eigen titel voor de startpagina**: "WonZo — Slim spul voor thuis, tuin,
  sport en dieren" (51 tekens; was 28). De h1 blijft "Slim spul voor thuis".
- **IndexNow**: na elke geslaagde catalogusronde gaan de productpagina's die
  in die ronde veranderden (volgens `lastmod`) naar api.indexnow.org (Bing,
  Yandex en anderen; niet Google). Geen persoonsgegevens
  (`docs/PRIVACY.md` § Ontvangers). Alleen in productie en alleen met
  `INDEXNOW_KEY`; de sleutel staat op `/indexnow.txt`. Een mislukte melding
  breekt de catalogustaak niet. Een verwijderd product wordt niet gemeld:
  dat ziet de zoekmachine aan de 404 en de sitemap.

**Niet in code, voor de eigenaar:**
1. **Bots met 403.** Googlebot en bingbot krijgen 403 van de CDN van
   Hostinger. Controleer dat in Search Console ("Live URL testen") en Bing
   Webmaster Tools; pas zo nodig de botbescherming in hPanel aan.
2. **`http://www` neemt 2 stappen.** Die eerste stap zet de CDN, vóór de
   applicatie.
3. **`INDEXNOW_KEY` instellen** op de live site.

**Te beantwoorden:** CSP afdwingen, en wanneer; IndexNow aanzetten (sleutel
instellen); akkoord met de nieuwe, kortere productadressen.

---

## D-40 · Paginering van categoriepagina's

- **Status:** OPEN
- **Depends on:** —

Een categoriepagina toont nu alle artikelen in één keer: `/wonen` is 1,97 MB
HTML met 285 kaarten (`GEMETEN` 2026-12-12, lokaal), live 1,3 MB (audit
2026-12-08). Voorstel uit WZ-2 (`docs/requirements/WZ-2_seo-spec.md`
§ Besluit-voorstel paginering): pagina's van 48 met `?pagina=N`, een eigen
canonical per pagina, gefilterde of gesorteerde varianten `noindex`, alleen
pagina 1 in de sitemap. Alternatieven: "meer laden" in de browser, of alles op
één pagina laten.

**Te beantwoorden:** pagina's, meer laden, of zoals nu; hoeveel per pagina.

**Gebruiker (2026-12-12, WZ-2): pagina's van 48** met `?pagina=N`, zoals
voorgesteld. Verworpen: "meer laden" (Google klikt geen knoppen; meer werk voor
toegankelijkheid) en alles op één pagina (zware pagina, groeit mee met de
catalogus). Ook beantwoord in WZ-2: geen `FAQPage`-markup (Google toont geen
FAQ-resultaten meer); in de bedrijfsgegevens alleen de rechtsvorm "eenmanszaak"
erbij, geen telefoon en geen `sameAs`; AI-crawlers blijven alles mogen lezen.

**Gebouwd (2026-12-12, WZ-2):** `PAGE_SIZE` 48, `paginate`, `pageWindow` en
`parseListingQuery` (`pagina`) in `src/lib/catalog/query.ts`; de canonical- en
`noindex`-regels in `listingMetadata` (`src/lib/seo.ts`); `Pagination.tsx`.
Pagina 1 is het pad zonder parameter; pagina N heeft een eigen canonical, eigen
hreflang en " — pagina N" in titel en omschrijving; een gefilterde,
doorzochte of anders gesorteerde variant is `noindex,follow` met de gewone
canonical. Een pagina voorbij de laatste geeft een lege staat met een link
terug (status 200). `AANNAME`: die pagina krijgt geen `noindex`, want
`generateMetadata` leest de catalogus niet; te meten. 0, negatief, tekst of
een enorm getal in `pagina` wordt genegeerd (pagina 1). Gemeten: alleen met de
mock (9 artikelen op `/wonen`); de venster- en canonicalregels staan in
unit-tests, de omvang van `/wonen` met 285 artikelen is niet opnieuw gemeten.

---

## D-41 · Adres aanvullen op postcode en huisnummer

- **Status:** OPEN
- **Depends on:** —

**Gebruiker (2026-12-18):** het afrekenformulier vult straat en plaats aan
met de API van **gratis-postcodedata.nl**.

GEDOCUMENTEERD (gratis-postcodedata.nl en de OpenAPI-beschrijving 2.1.0,
gelezen 2026-12-18):
- `GET /api/postcode/{postcode}/{huisnummer}`, zonder sleutel en zonder account;
- 60 verzoeken per minuut per IP-adres, en een 429 als dat op is;
- 404 als het adres niet bestaat;
- Nederland en België;
- gebouwd door LJPc, "100 % gratis en open source", met de dataset op GitHub.

**Niet gevonden:**
- voorwaarden of licentie (of commercieel gebruik mag);
- een privacyverklaring en wat de dienst logt;
- de databron (BAG?);
- CORS-headers;
- een SLA.

**Uitwerking (Claude, te bevestigen in de story WZ-6):**
- Het verzoek gaat via de eigen server, niet vanuit de browser. Zo ziet de dienst het IP-adres van de klant niet, en blijft de CSP gelijk.
- Alleen postcode en huisnummer gaan erheen.
- Alleen adressen in Nederland (D-14).
- De velden blijven altijd met de hand in te vullen: valt de dienst uit (429, 503, timeout), dan kan de klant gewoon verder.
- Postcode en huisnummer vormen samen een adres, dus een persoonsgegeven: er komt een regel in `docs/PRIVACY.md` § Ontvangers.

**Te beantwoorden:**
- de licentie of voorwaarden van de dienst (GitHub nalezen);
- of de grens van 60 per minuut, die voor de hele winkel geldt omdat alles via één server-IP loopt, genoeg is;
- akkoord van de eigenaar op een ontvanger zonder privacyverklaring.

GEDOCUMENTEERD (GitHub `LJPc-solutions/Nederlandse-adressen-en-postcodes`, gelezen 2026-12-18):
- de data heeft volgens de README een CC0-licentie ("geen restricties"), met coördinaten van het Kadaster. De voorwaarden van de bron zelf zijn niet nagelezen;
- er is geen LICENSE-bestand, en de API heeft geen gebruiksvoorwaarden;
- er is geen privacyverklaring en geen verklaring over wat de dienst logt;
- niets over CORS;
- meer dan 60 per minuut: maatwerk via LJPc.

**Gebruiker (2026-12-18):**
- **Via de eigen server**, zoals voorgesteld. Verworpen:
  - rechtstreeks vanuit de browser: de dienst ziet dan het IP-adres van de klant, de CSP moet worden aangepast en CORS is onbekend;
  - een eigen kopie van de dataset: miljoenen rijen, en die moeten worden bijgehouden.
- **Akkoord met deze ontvanger zonder privacyverklaring of voorwaarden.** Alleen postcode en huisnummer gaan erheen; naam, e-mail en het IP-adres van de klant niet.

Nog open: of 60 per minuut voor de hele winkel genoeg is. Dat wordt gemeten na livegang.

**Gebruiker (2026-12-18, GATE 1 van WZ-6, `docs/requirements/WZ-6_postcode-aanvullen.md`):**
- De browser stuurt een POST naar de eigen route, niet een GET: zo komt het adres niet in een URL of in de logs.
- Aanvullen gebeurt alleen als alle resultaten dezelfde straat en plaats hebben.
- Wat de klant zelf typte, wordt nooit overschreven.
- Grenzen: 30 aanvragen per 10 minuten per bezoeker en 50 per minuut voor de hele winkel. Na 3,5 s wordt het opgegeven, zonder nieuwe poging.
- De server onthoudt een opgevraagd adres 24 uur in het geheugen, hoogstens 500 adressen, zonder iets dat naar een klant wijst.
- Getest wordt met een nagebootste dienst. Daarnaast komt één handmatige controle met een paar echte aanvragen.

**Lead na de review (2026-12-18), uitwerking binnen die antwoorden, te bevestigen:**
- de grens voor de hele winkel is 20 per 30 s in plaats van 50 per minuut. De teller werkt met vaste vensters, dus een minuut kan drie vensters raken: met 50 per minuut kon dat 100 aanvragen worden, met 25 per 30 s nog 75. Met 20 per 30 s blijft het hoogstens 60, de grens van de dienst;
- naar de dienst gaan alleen de cijfers van het huisnummer. Een toevoeging verandert straat en plaats niet, en het formaat dat de dienst voor een toevoeging verwacht, is niet gemeten;
- een storing wordt niet de hele sessie onthouden: na 45 s mag dezelfde aanvraag opnieuw;
- een 400 van de dienst geldt als storing, niet als "niet gevonden".

Belangenafweging bij "gerechtvaardigd belang":
- alleen postcode en huisnummer gaan naar de dienst;
- het aanvullen is een hulp en geen voorwaarde om te bestellen;
- de klant kan straat en plaats altijd zelf invullen.

Verworpen: een GET met een cache in de browser, en het patroon van 8 s met 2 nieuwe pogingen (`docs/SUPPLIER_RESILIENCE.md`). Dat laatste is bedoeld voor de inkoop, niet voor een hulp bij het invullen.

---

## Beslislog

| Datum | Beslissing | Wijziging |
|---|---|---|
| 2026-12-18 | D-07, D-38, D-39 | WZ-5 (gebruiker, uitbreiding T-8–T-10; lead na review en SEO-check): titels ≤60 tekens incl. " \| WonZo" (h1, adres en `Product.name` houden de volledige eigen naam, D-07); descriptions ≤155, ook met paginanummer; de koopgids heeft `Article` met de organisatie inline als auteur en `og:type` article (D-38); "Meer in {subcategorie}" met hoogstens 4 artikelen; de `[lang]`-layout heeft geen standaardtitel meer, elke pagina zet haar eigen titel, bewaakt door een test; de 404 heeft precies één titel. Bewust niet gedaan: `image` in Article, en linkequity en titelbotsingen eerst meten met de echte catalogus |
| 2026-12-31 | D-04 | Gebruiker: een terugboeking stopt de inkoop bij BigBuy, ook als de bestelling al op inkoop wacht. Gebouwd voor elke hold; uitwerking te bevestigen bij D-04 |
| 2026-12-18 | D-41 | Gebruiker: de postcode-aanvulling loopt via de eigen server (niet vanuit de browser, geen eigen kopie van de dataset). Akkoord met gratis-postcodedata.nl als ontvanger van postcode en huisnummer, zonder privacyverklaring of voorwaarden. De licentie is nagelezen: data CC0 volgens de README, API zonder voorwaarden. WZ-6 start na WZ-5 |
| 2026-12-18 | D-05, D-33 | WZ-4 (lead, na de review): de betaalmethodes (logo's en tekst) staan alleen als afrekenen aanstaat (`checkoutAvailable()`); bij "uit" zou het een belofte zijn die de knop ontkent. Merkfilter: "Toon nog n merken". Google Pay in een vak van 72 px, zodat het zichtbaar even hoog is als de andere logo's (bestand onbewerkt) |
| 2026-12-18 | D-33, D-38, D-41 | Gebruiker (GATE 1 van WZ-4 en WZ-5): betaalmethodes met de officiële logo's (iDEAL \| Wero, Apple Pay, Google Pay), creditcard als tekst; koopblok vóór de eigen inleiding (G-1); in het donkere thema een rand van 2 px op de gekozen pil en de huidige pagina, zonder nieuwe kleur (D-33, de kleuren blijven ter goedkeuring); de gids heeft als publicatie- en wijzigingsdatum 2026-12-08 en de organisatie als auteur (D-38). Nieuw: D-41, adres aanvullen met gratis-postcodedata.nl (WZ-6) |
| 2026-12-12 | D-40 | Gebruiker (WZ-2): categorieën in pagina's van 48 (`?pagina=N`); geen FAQPage-markup; rechtsvorm "eenmanszaak" in de bedrijfsgegevens, geen telefoon of `sameAs`; AI-crawlers blijven toegestaan |
| 2026-12-12 | D-17 | Gebruiker (WZ-1): Playwright en `@axe-core/playwright` toevoegen; ook voor WZ-1: kleinste tekst 14 px (BRAND volgt SCHERMEN), slanke kop op afrekenen, koopblok met knop over de volle breedte, merk blijft op de productkaart (SCHERMEN aangepast), 30-minutenmelding bij de betaalknop zonder afteller |
| 2026-12-08 | D-02 | Gebruiker: een artikel dat alleen op voorraad afvalt, houdt zijn pagina als "tijdelijk uitverkocht" (zonder knop, `OutOfStock`) tot 30 dagen na het laatste moment dat het te koop was, daarna 404 (migratie 0016). Gebouwd; de 30 dagen te bevestigen |
| 2026-12-08 | D-07 | Gebruiker: eigen productnaam per taal in `/beheer/productteksten` (migratie 0015); geldt voor titel, h1, adres (oude adres 308), zoeken, markering en bestelregel. Gebouwd |
| 2026-12-08 | D-39 | Gebruiker: alle verbeterpunten uit de technische audit. Gebouwd: CSP met een nonce (eerst Report-Only), `lastmod` per product, slugs tot 60 tekens (oude adressen 308), titel van de startpagina, IndexNow (uit tot `INDEXNOW_KEY`). Bots met 403 en `http://www` blijven bij de eigenaar (CDN) |
| 2026-12-08 | D-38 | Gebruiker: koopgids over het eigen assortiment in plaats van vergelijkingen met andere winkels; eerste gids "Opbergen en organiseren" in drie secties; teksten, artikelkeuze en afmetingen bevestigd; link in voettekst, startpagina, categorie, productpagina en `llms.txt`. Gebouwd |
| 2026-12-07 | D-13 | Gebruiker: de goedkoopste vervoerder mét bewijs van aflevering per bestelling; BigBuy weigerde de eerste echte bestelling zonder vervoerder (HTTP 400, gemeten). Gebouwd |
| 2026-11-27 | D-07 | Gebruiker: eigen productinleidingen (NL en EN) na de SEO-audit; scherm `/beheer/productteksten`, recht "productteksten" alleen voor de rol eigenaar (te bevestigen), migratie 0014. Gebouwd |
| 2026-11-24 | D-07 | Gebruiker: herstel van de enige eigenaar met `pnpm admin:herstel` (uitnodigingslink in de terminal, logboekregel); geen "wachtwoord vergeten" per mail. Gebouwd |
| 2026-11-17 | D-02, D-04, D-07, D-22 | Eigenaar via de gebruiker: Fitness › Accessoires erbij, buiten sporten niet (D-02); terugbetalen na 24 uur weigeren alleen na goedkeuring van de eigenaar in het paneel, niet meer automatisch (D-04); één beheerder, een volgende krijgt dezelfde rechten, geen bedraggrens (D-07); prijs en artikelen 30 minuten vast vanaf het afrekenen, gemeld in de winkelwagen (D-22). Gebouwd, behalve het vasthouden van de voorraad (D-22, te bevestigen) |
| 2026-11-13 | D-33 | Gebruiker namens de eigenaar: donker thema voor de webshop (niet het beheer), apparaat + knop, kleuren voorgesteld door Claude. Gebouwd; de eigenaar keurt de kleuren nog goed |
| 2026-11-13 | D-04 | Gebruiker: na 24 uur weigeringen bij BigBuy vanzelf annuleren en volledig terugbetalen, met een mail aan de beheerder om op te waarderen; prijs boven 10 % blijft de keuze van de eigenaar. Gebouwd |
| 2026-11-13 | D-05 | Gemeten in testmodus: methodes actief, vervaltijd 15 minuten, dezelfde sleutel geeft dezelfde betaling, met een ander bedrag HTTP 400; een hele bestelling lokaal betaald met iDEAL en als betaald vastgelegd |
| 2026-11-02 | D-08 | Kortingscodes gebouwd (migratie 0013): winkelwagen, afrekenen, factuur, retour en beheer; uitwerkingen te bevestigen bij D-08 |
| 2026-11-02 | D-03, D-08, D-15, D-16 | Bevestigd door de gebruiker: D-16, D-03 en D-08 `DECIDED`. D-15: een code wordt proportioneel verdeeld, de rest naar de grootste rest, bij gelijkstand de eerste regel (D-15 blijft OPEN voor de boekhouder) |
| 2026-11-02 | D-03, D-08, D-16 | Antwoorden (gebruiker): opslag op inkoop, standaard plus per subcategorie (D-03); kostprijs = inkoop + betaalkosten per stuk (D-16); acties op categorie, subcategorie of artikel, codes met één keer per mailadres (D-08). Statussen nog niet `DECIDED` |
| 2026-11-02 | D-03 | Tussenafspraak (gebruiker): verkoopprijs = adviesprijs + btw tot de prijsregel; gebouwd, voorbeeldprijzen omgezet naar excl. btw zonder zichtbaar verschil (op vijf na een cent). D-03 blijft BLOCKED op D-16 |
| 2026-11-02 | D-01, D-03 | BigBuy (ticket A): inkoop- én adviesprijs exclusief btw. De lokale prijzen (adviesprijs als prijs incl. btw) staan daardoor 21 % te laag; de prijsregel blijft D-03 (BLOCKED op D-16). Ticket C: geen filter op voorraad (`docs/api/VRAGEN.md`) |
| 2026-10-31 | D-05 | Eigenaar: zakelijke rekening geregeld; het Mollie-account kan worden aangevraagd. BigBuy-tickets A, B, C en de herhaling ingediend (`docs/api/VRAGEN.md`) |
| 2026-10-22 | D-03, D-04, D-09 | Antwoord BigBuy vastgelegd (`docs/api/VRAGEN.md`): btw op adviesprijs en verzendkosten niet beantwoord, eigen tickets gevraagd (D-03 blijft BLOCKED); annuleren alleen via ticket bevestigd, "Schedule your orders" als optie (D-04); retourverzending nooit terugbetaald (D-09, D-16) |
| 2026-10-19 | D-07 | Eigenaar: sessie 30 minuten inactief en 12 uur maximaal; lokale doorgang blijft (alleen `pnpm dev` op localhost); QR-code met uqr 0.1.3 (toestemming). Inloggen met 2FA, herstelcodes, opzetpagina, uitnodigingen en het scherm Beheerders gebouwd |
| 2026-10-15 | D-02 | Eigenaar: thuis sporten in een eigen hoofdcategorie Sport, niet onder Buitenleven; oud adres leidt om. Buiten sporten nog niet: gemeten 2026-10-05 is er vrijwel niets leverbaar, keuze aan de eigenaar |
| 2026-10-15 | D-12, D-35 | Eigenaar: beoordelingen nu al, eigen systeem, winkel én artikelen, uitnodiging 7 dagen na aflevering met afmeldlink (D-12); uit "later" gehaald (D-35) |
| 2026-10-15 | D-10, D-32 | Eigenaar: eigen statistieken op de server zonder cookies (geen banner); servers Hostinger in Nederland; eenmanszaak (D-10, blijft BLOCKED). Juridische teksten NL en EN, Nederlands beslissend (D-32) |
| 2026-10-13 | D-07, D-09 | Eigenaar: te late of afwijkende betaling als betaald vastleggen, beheerder betaalt terug (D-07); retourformulier met mailadres en factuurnummer, reden per artikel (ook "geen reden"), retourlabel door BigBuy in het pakket (te bevestigen, vraag 24), deels terugbetalen mag, termijn via tracking (D-09) |
| 2026-10-12 | D-15, D-21 | Eigenaar: btw per product, totalen excl. en incl. (D-15, nog OPEN tot de boekhouder bevestigt; verzendkosten bij twee tarieven open). Facturen en creditnota's gebouwd met pdfkit en DM Sans (toestemming eigenaar voor beide downloads): na het venster, nummer uit de teller, PDF opgeslagen; btw-overzicht per maand in het paneel |
| 2026-10-12 | D-29 | Mail gebouwd met nodemailer (toestemming eigenaar): bevestiging, annulering, meldingen aan de beheerder, via de outbox met backoff; voorvertoning in het paneel en een los testscript. Btw-bedrag in de bevestiging wacht op D-15 |
| 2026-10-12 | D-04 | Automatisch inkopen gebouwd: na het venster een inkooporder, controle bij BigBuy (tot 10 % duurder), dan pas bestellen; geen antwoord → opzoeken op het ordernummer; weigering → meteen een melding en 24 uur elk half uur opnieuw, daarna kiest de eigenaar. `REJECTED → SUBMITTING` toegevoegd aan de statusregeling (volgt uit D-04). Staat uit tot `SUPPLIER_ORDERING=live` |
| 2026-10-12 | D-07, D-09, D-21, D-29 | Eigenaar: beheerpaneel op `/beheer` met drie vaste rollen, terugbetalen alleen eigenaar, inloggen als laatste met lokale doorgang tot dan, beheerder kiest bij een hold (D-07); retour pas terugbetalen na akkoord van de beheerder (D-09); btw-nummer en toestemming voor een PDF-bibliotheek (D-21); mail via Hostinger, beslist (D-29) |
| 2026-10-10 | D-05, D-09 | Beslist door de eigenaar: Mollie met hosted checkout; iDEAL, Apple Pay, Google Pay en creditcard (D-05). Onderzoek Mollie vastgelegd. D-09 van BLOCKED naar OPEN: D-05 is beslist, de informatie is nog niet compleet |
| 2026-10-10 | D-04, D-05, D-07, D-21 | Antwoorden eigenaar op D-04 (na `PAID` en een eigen annuleervenster van 30 minuten, 24 uur opnieuw proberen, alleen moneybox met saldo in beheer, annuleren kan niet via de API, prijsverschil tot 10 %) en D-21 (altijd factuur, `2026-00001` en `C2026-00001`, PDF altijd opslaan, orderbevestiging bij betaling en factuur na het venster; bevestiging door de boekhouder volgt); retouren bij BigBuy uitgezocht en retouradres (D-09); voorkeur Mollie na de zakelijke rekening (D-05, open); beheer met 2FA (D-07, verder open) |
| 2026-10-01 | D-00 – D-24 | Herschreven naar statusformaat met afhankelijkheden; D-14 – D-24 toegevoegd bij de herziening van de template |
| 2026-10-01 | D-25 – D-28 | Vastgelegd op instructie van de eigenaar (herziening template) |
| 2026-10-06 | D-03, D-06, D-07, D-19, D-31 | Beslist door de eigenaar: MySQL bij Hostinger (D-06); catalogus in de database, nachtelijk verversen en voorraad elke 2 uur, foto's via het eigen domein (D-31); sleutel pas live na de prijsregel (D-03). D-07 en D-19 van BLOCKED naar OPEN |
| 2026-10-05 | D-13 | Beslist door de eigenaar: € 5,95, gratis vanaf € 50, grote artikelen (boven € 15 eigen verzendkosten) per stuk en nooit gratis; artikelen zonder bekende verzendkosten niet in de winkel |
| 2026-10-05 | D-13, D-15 | Fase 2 (winkelwagen): verzendkosten "worden nog vastgesteld" tot D-13; "Prijzen inclusief btw" zonder btw-bedrag tot D-15 (eigenaar). Onderzoek drempel gratis verzending (`docs/ONDERZOEK.md` § 8). Knop "In winkelwagen" alleen op de productpagina; adressen `/winkelwagen` en `/en/cart` (eigenaar) |
| 2026-10-05 | D-01 | Inkoopprijs excl. btw `GEMETEN` (schermafdruk V0710266); adviesprijs vermoedelijk ook, te bevestigen |
| 2026-10-05 | D-37 | Eigenaar: geen uitzondering op `pnpm audit`, wachten op een gerepareerde `braces`; ESLint blijft |
| 2026-10-05 | D-17, D-32 | Taal in de URL en eigen vertaaloplossing, alleen winkelteksten (D-32); Vitest en Playwright (D-17, verder open). Pakketten voor fase 1 goedgekeurd: next, react, react-dom, typescript met types, tailwindcss met @tailwindcss/postcss, eslint met eslint-config-next, vitest |
| 2026-10-05 | D-01, D-02 | Beslist door de eigenaar: BigBuy (D-01); selectieregel en toegestane subcategorieën, gereviseerd uitgesloten, InnovaGoods toegestaan (D-02). D-04, D-13, D-16, D-22 van BLOCKED naar OPEN |
| 2026-10-05 | D-36 | Beslist door de eigenaar: woningtextiel later, uitsluitingslijst akkoord |
| 2026-10-05 | D-05, D-13, D-34, D-35 | Voorstellen uit `docs/ONDERZOEK.md` doorgevoerd: iDEAL als eis (D-05), levertijd tonen (D-13), wettelijke productinformatie (D-34, open; standpunt eigenaar over oud voor nieuw vastgelegd), inhoud eerste versie (D-35) |
| 2026-10-05 | D-00, D-30, D-32 | D-30 bevestigd door de eigenaar; Nederlands standaardtaal (D-32); opgave eigenaar dat Next.js op Hostinger draait (D-00) |
| 2026-10-05 | D-00, D-14, D-32, D-33 | Beslist door de eigenaar: Next.js, TypeScript, pnpm, Tailwind, Hostinger (D-00); euro en Nederland (D-14); Nederlands en Engels (D-32); eerste versie zonder donkere modus (D-33, open). D-05, D-06, D-17, D-18 van BLOCKED naar OPEN: D-00 is beslist, de informatie is nog niet compleet |
| 2026-10-05 | D-04 | Documenten aangepast aan automatisch inkopen (beheer, mail, state machine, dreigingsmodel, observability, idempotentie, checklist); wat er na een mislukte inkoop gebeurt blijft open |
| 2026-10-05 | D-00, D-04, D-31 | Hostingpakket vastgelegd bij D-00; antwoord van de eigenaar op D-04 (automatisch inkopen) vastgelegd, status blijft BLOCKED tot D-01; D-31 toegevoegd |
| 2026-10-04 | D-29, D-30 | Set geplaatst in het WonZo-project; D-29 toegevoegd (OPEN); correcties goedgekeurd door de eigenaar (D-30); aannamelijsten bij D-00 en D-06 |
