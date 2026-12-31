# Beheerpaneel — wat de eigenaar nodig heeft

De winkel is voor de klant, dit paneel is voor de eigenaar. Dat is een ander
soort scherm: het wordt niet gelezen maar **bediend**, elke dag, vaak haastig
en vaak op een telefoon.

Inloggen, rechten en het logboek staan in `.claude/rules/beveiliging.md`. Dit
bestand gaat over wat er op de schermen hoort. Rollen, pad en wat er gebouwd
wordt: D-07.

**Gebouwd (fase 6, 2026-10-12):** `/beheer` met het dashboard, de
bestellijst, het scherm per bestelling en de knoppen bij een bestelling die
aandacht vraagt (`src/app/beheer/`, `src/lib/admin/`). Inloggen komt als
laatste (D-07); tot dan opent het paneel alleen lokaal.

**Aangevuld (2026-10-15)**, na het naast de bouwbeschrijving van de eigenaar
leggen: in de bestellijst per regel de stand bij BigBuy; bij een inkooporder
zonder uitsluitsel de knop "status opvragen bij BigBuy" (op de eigen
referentie, nooit opnieuw bestellen); een waarschuwing als BigBuy een andere
inkoopprijs rekende dan bevroren; zoeken in de facturen op nummer,
ordernummer, naam, mailadres of bedrag (met POST: geen persoonsgegeven in de
URL); bij elke open retour de wettelijke klok (14 dagen na de melding), en
een melding voor iedereen op het dashboard als er retouren wachten; op het
dashboard de facturen per jaar en maand (recht "facturen") en het bezoek met
de trechter winkelwagen → afrekenen → betaling gestart → betaald (recht
"statistieken", uit de eigen telling en de bestellingen — geen volgen per
bezoeker, D-10). **Prijzen en acties (2026-11-02):** `/beheer/prijzen`
(recht "prijzen", alleen de eigenaar) en `/beheer/kortingen` (recht
"kortingen"), zie § Prijzen en § Kortingen en acties, met daar ook de
kortingscodes.

---

## De grondvraag

**Een beheerscherm beantwoordt "wat moet ik nu doen", niet "hoe gaat het".**
Een getal waar geen handeling bij hoort is decoratie. Bouw geen grafieken die
niemand gebruikt om een beslissing te nemen — dat is de makkelijkste manier om
een paneel te maken dat er indrukwekkend uitziet en waar de eigenaar niets aan
heeft.

Bij elk blok dat je toevoegt: **welke handeling volgt hieruit?** Is het
antwoord "geen", dan hoort het er niet.

---

## Dashboard

Het eerste scherm na het inloggen. Hooguit een handvol tegels, en elke tegel is
een deur naar werk dat openstaat.

| Tegel | Waarom het werk is |
|---|---|
| Inkoop vastgelopen: inkooporder `UNKNOWN` of `REJECTED` (bijv. te weinig tegoed bij de leverancier) | inkopen gaat automatisch (D-04); hier staat alleen wat niet lukte: meer dan 10 % duurder (de eigenaar besluit), geweigerd (wordt 24 uur opnieuw geprobeerd), na 24 uur wacht de bestelling op de eigenaar: annuleren en volledig terugbetalen met één knop (bedrag bevestigen), of opnieuw proberen (D-04, eigenaar 2026-11-17; nooit automatisch), of antwoord onbekend (wordt nagevraagd op het ordernummer) |
| Tegoed bij de leverancier | te weinig tegoed laat de volgende inkoop mislukken; opwaarderen vóór het zover is |
| **Vraagt aandacht**: order on hold, betaald na verloop, bedrag wijkt af, terugbetaling of inkooporder `UNKNOWN`/`FAILED`/`REJECTED`, mail die niet weg kan | hier is iets mis dat een mens moet beslissen (`docs/PAYMENTS.md`) |
| Omzet deze maand | de enige die puur informatief mag zijn |
| Openstaande retouren | hier wacht een klant op geld |
| Beoordelingen die aandacht vragen | een lage score hoort beantwoord |

De tegel "vraagt aandacht" is leeg in een gezonde winkel. Staat er iets in, dan
staat er per regel wat er moet gebeuren.

Zet bij een bedrag dat later nog verandert erbij **wat het is**: "omzet, vóór
retouren" is een ander getal dan "omzet". Een tegel die stilletijd iets anders
betekent dan de boekhouding is erger dan geen tegel.

**Een lege nieuwe winkel heeft lege tegels.** Zorg dat die er dan niet uitzien
als een fout: "nog geen bestellingen" is een zin, geen streepje.

**Volgorde op het scherm (WZ-7):** rode waarschuwingen; "Vraagt aandacht" met
het aantal en per regel de knop "Bekijk" met het ordernummer (een retour
verloopt zichtbaar); dan de informatieve meldingen (voor elke rol), de tegels,
de laatste bestellingen, beoordelingen, facturen en bezoek.

---

## Bestellingen — de werkvoorraad

### De lijst

Dit is geen archief maar een wachtrij. Sorteer op wat er nog moet gebeuren,
niet alleen op datum.

- Per regel: ordernummer, datum, klant, bedrag, status, en **of er al
  bij de leverancier besteld is** (status van de inkooporder).
- Zoeken op ordernummer en op mailadres. Dat zijn de twee dingen waarmee een
  klant belt.
- Filteren op status, en een duidelijk onderscheid tussen "betaald, nog niets
  gedaan" en "afgehandeld".
- Paginering. Een lijst die alles ophaalt werkt prima bij vijftig bestellingen
  en valt om bij vijfduizend.

### De bestelling zelf

Inkopen gebeurt automatisch (D-04): dit scherm is geen werkbon maar een
**controlescherm**. De eigenaar moet hier in één oogopslag zien of de inkoop
gelukt is, en zo niet, waarom.

- De regels met het artikelnummer **zoals de leverancier het kent**, niet zoals
  de klant het ziet.
- Komen de artikelen bij twee bronnen vandaan, dan staat dat er met een
  waarschuwing bij: dat worden twee inkooporders.
- Het afleveradres in één blok, zo over te nemen.
- Bedragen zoals ze op de factuur staan: subtotaal, korting, verzending, btw.
- **Per inkooporder de status bij de leverancier**, met het ordernummer daar,
  de eigen referentie die is meegestuurd en de werkelijke inkoopprijs
  (`docs/STATE_MACHINES.md` § Supplier order). Wijkt de inkoopprijs af van de
  snapshot, dan zegt het scherm dat.
- **Staat een inkooporder op `UNKNOWN`**: een knop "status opvragen bij de
  leverancier" (op de eigen referentie) — nooit "opnieuw bestellen".
- De aanbieding (verkoper) waarmee gerekend is, zodat er bij dezelfde wordt
  ingekocht.
- De betaalstatus, met het kenmerk van de betaaldienst erbij voor als er iets
  nagezocht moet worden.

**Volgorde (WZ-7):** kop; wat er stilstaat en waarom, met de knoppen eronder;
een open retour (aangemeld, ontvangen of in terugbetaling); inkoop bij de
leverancier; artikelen; adres (mailen en bellen met één tik); betalingen;
factuur; pakketten; retouren als er geen open is; geschiedenis en logboek
ingeklapt. Een fout of bedrag staat nooit in een uitklapper. De uitkomst van
een handeling blijft onderaan het scherm staan, ook als de knoppen na het
verversen weg zijn.

---

## Facturen

- Nummering, inhoud en creditnota's: `docs/FACTUUR.md`.
- Te downloaden als PDF, en terug te vinden op nummer.
- Een overzicht per maand met de btw per tarief: dat is wat de boekhouder
  vraagt.

---

## Prijzen

Hier stelt de eigenaar zijn marge in. Twee dingen maken het verschil tussen
bruikbaar en eng:

- **Laat zien wat een instelling doet met een echt artikel** voordat hij
  opslaat. "15% opslag" zegt niets; "dit filter gaat van € 8,40 naar € 9,66"
  zegt alles.
- **Zeg het als de ondergrens ingrijpt.** Vraagt de eigenaar 40% korting en kan
  de marge er maar 9%, dan hoort het paneel dat te melden — niet stilletjes 9%
  toepassen en 40% blijven tonen.

De volledige opbouw — prijsregel, actie, code en hun onderlinge grenzen — staat
in `docs/PRIJZEN.md`.

Leg vast waaraan een prijsregel hangt, en gebruik overal dezelfde sleutel. Een
regel die op de ene pagina geldt en bij het afrekenen niet, laat de klant een
ander bedrag betalen dan hij zag.

**Gebouwd (2026-11-02, D-03, D-16; het scherm vernieuwd 2026-12-31, WZ-8):** het
scherm beantwoordt vóór het opslaan wat opslag is, of de prijzen omhoog of
omlaag gaan en met hoeveel euro. Van boven naar beneden: hoe een prijs tot
stand komt (een echt artikel uit inkoop, opslag en btw); de standaardopslag,
met wat er nu geldt en tijdens het typen hoeveel artikelen goedkoper, duurder
of gelijk worden; per subcategorie een typisch artikel met zijn prijs nu en
straks, en de hoogste korting daarop; de betaalkosten met de ondergrens.
"Controleren" herhaalt de telling, als waarschuwing wanneer er iets goedkoper wordt, en
toont elke wijziging; pas dan "Ja, opslaan". Alle bedragen komen uit
`priceProduct` (`src/lib/pricing/preview.ts`), zonder acties. "Typisch" is de
opslag in de adviesprijs het dichtst bij de mediaan van de groep. Voor de
telling gaan de inkoopprijzen naar de browser, alleen op dit scherm (recht
"prijzen"). Opgeslagen met de versie die het formulier zag (heeft iemand
anders tussendoor opgeslagen, dan wordt het geweigerd), met oude en nieuwe
waarden in het logboek. Daaronder de artikelen die op de ondergrens staan. De
regel hangt aan de subcategorie van het artikel zelf
(`src/lib/pricing/rules.ts`); de winkel rekent er binnen een minuut mee.

---

## Kortingen en acties

- Een actie wijst een groep aan, met een begin- en einddatum.
- **Stoppen is niet weggooien.** Een afgelopen actie blijft staan, anders is
  over een half jaar niet meer te verklaren waarom een oude bestelling die
  prijs had.
- Overlappende acties: zeg welke wint (de hoogste, en niet stapelen) en toon
  dat ook.
- Kortingscodes zijn iets anders dan acties: percentage, minimumbedrag,
  looptijd, een maximum aantal, en eventueel "één keer per klant" — dat laatste
  hangt aan een unieke sleutel in de database, niet aan een controle in code.
- Bij een actie op een groep die je niet kunt uitlijsten: zeg dat in het
  paneel. Anders zet de eigenaar een actie aan die werkt maar nergens
  zichtbaar is, en denkt hij dat er iets stuk is.

**Gebouwd (2026-11-02, D-08):** een actie op een categorie, een subcategorie
of één artikel (op artikelnummer), met percentage (1–95 %), begin en einde in
Nederlandse tijd, na "Controleren". Per lopende actie: bij hoeveel artikelen
hij geldt, bij hoeveel de ondergrens hem kleiner maakte, en waar er geen
ruimte was. "Stoppen" zet het einde op nu; de actie blijft in de lijst. De
winkel toont het toegepaste percentage, naar beneden afgerond, en het einde
van de actie; een doorgestreepte "van"-prijs nog niet (die vraagt 30 dagen
prijsgeschiedenis, die vanaf nu wordt bijgehouden).

**Gebouwd (2026-11-02, D-08): kortingscodes**, op dezelfde pagina: code (3–32
letters, cijfers of streepjes, uniek, ook na het einde), percentage (1–95 %),
minimumbedrag over de artikelen (leeg: geen), hoe vaak in totaal (leeg:
onbeperkt), begin en einde, na "Controleren". Per code hoe vaak hij gebruikt
is (alleen betaalde bestellingen) en "Stoppen" (de rij blijft). Is een code
door twee betaalde bestellingen tegelijk over het maximum gegaan, of door
hetzelfde mailadres twee keer gebruikt, dan staat de tweede bestelling in
"vraagt aandacht" (`CODE_EXHAUSTED`, `CODE_USED`): de beheerder zet door of
annuleert en betaalt terug. De bestelling toont de code en de korting.

---

## Retouren

- Aanvragen komen binnen met ordernummer en mailadres, al gecontroleerd.
- Drie knoppen in volgorde: **ontvangen** → **terugbetalen** → of **afwijzen
  met reden**.
- **Terugbetalen is de enige knop in het hele paneel die geld verplaatst.** Dus
  met een bevestiging met het exacte bedrag, en het bedrag wordt server-side
  berekend — nooit overgenomen uit het formulier.
- Wat er in de administratie komt is wat de betaaldienst zegt te hebben
  teruggeboekt. Verschilt dat van wat er gevraagd was, dan zegt het scherm dat.
  Staat een terugbetaling op `UNKNOWN`, dan toont het scherm dat en biedt het
  "status opvragen" — geen tweede "terugbetalen"-knop.
- Afwijzen vraagt een reden, en die reden wordt vastgelegd.

**Gebouwd (2026-10-13):** `/beheer/retouren` en een blok bij elke bestelling:
**pakket ontvangen**, dan **akkoord: terugbetalen** (het maximum staat
ingevuld; lager mag met een reden, de knop noemt eerst het exacte bedrag) of
**niet akkoord**. Wie er komt: het recht "retouren"; terugbetalen vraagt
"terugbetalen" — allebei alleen de eigenaar (D-07). Een open retour staat in
"vraagt aandacht". Daarnaast **als afgeleverd markeren**: BigBuy meldt de
aflevering, maar welke woorden het daarvoor gebruikt is nog niet gemeten.

---

## Beoordelingen

**Gebouwd (2026-10-15, D-12):** `/beheer/beoordelingen` (recht
"beoordelingen", ook marketing): alle, lage score zonder antwoord, verborgen;
antwoorden, verbergen en weer tonen met een reden (logboek); de bestellingen
die nog een uitnodiging krijgen, met de datum. Het scherm toont het
ordernummer, nooit de naam of het adres van de klant. Op het dashboard het
aantal lage scores zonder antwoord. Nog niet: een beoordeling echt wissen op
verzoek van de klant (nu: verbergen met die reden).

- Verschijnen meteen; verbergen kan alleen **met een reden**. Selectief
  publiceren is een oneerlijke handelspraktijk.
- Antwoorden werkt beter dan weghalen.
- Een verzoek om verwijdering moet uitvoerbaar zijn: daarvoor moet je weten
  welke beoordeling van wie is.

---

## Productteksten

**Gebouwd (2026-11-27, gebruiker, na de SEO-audit):** `/beheer/productteksten`
(recht "productteksten", alleen de rol eigenaar: marketing is volgens D-07
kortingen, beoordelingen en statistieken; verruimen is een keuze van de
eigenaar). Een lijst van de artikelen in de winkel, te zoeken op naam, merk
of artikelnummer en te filteren op met of zonder inleiding; per artikel één
formulier met de inleiding in het Nederlands en het Engels, en de
omschrijving van BigBuy ter vergelijking.

- De inleiding staat op de productpagina onder de naam, open (de tekst van
  BigBuy klapt eronder dicht). Ze gaat vóór de tekst van BigBuy in de meta
  description en in de markering.
- Waarom: de tekst van BigBuy staat letterlijk bij elke winkel die hetzelfde
  artikel verkoopt (SEO-audit 2026-11-27). Begin bij de artikelen die het
  meest verkopen of de diepste voorraad hebben.
- Gewone tekst, hoogstens 600 tekens per taal; leeg is geen inleiding. Opslaan
  alleen op de versie die het formulier toonde; elke wijziging in het logboek
  met de hele tekst ervoor en erna.

**Eigen productnaam (gebruiker, 2026-12-08, na de inhoudsaudit):** in
hetzelfde formulier, per taal (migratie 0015). Leeg: de naam van BigBuy, die
staat erbij.
- De catalogus zet de eigen naam op het artikel (`src/lib/catalog/provider.ts`).
  Daarom krijgen titel, h1, kaartjes, zoeken, adres, sitemap, markering en de
  bevroren bestelregel overal dezelfde naam.
- Een nieuwe naam geeft een nieuw adres. Het oude adres stuurt met een 308
  door op het artikel-id.
- Eén regel van hoogstens 120 tekens, met minstens één letter of cijfer (voor
  het adres).
- Zichtbaar na opslaan meteen in hetzelfde proces, en anders binnen een
  minuut.
- Een bestelling die al geplaatst is, houdt de naam van dat moment.

---

## Beheerders

- De eerste komt uit een opzetpagina die **zichzelf sluit** zodra er één is.
- Daarna met uitnodigingen, met een vervaltermijn op de link.
- Rechten per onderdeel, ook met één beheerder. Zodra er een tweede bijkomt wil
  je kunnen zeggen: wel bestellingen, geen prijzen.
- **Het logboek is zichtbaar in het paneel**, niet alleen in de database. Wie,
  wat, wanneer, waarop. Gebouwd (2026-10-13): `/beheer/logboek`, recht
  "logboek" (alleen de eigenaar).
- **Gebouwd (2026-10-19, D-07):** `/beheer/inloggen` (mailadres, wachtwoord en
  code in één formulier), `/beheer/opzetten` (de eerste eigenaar, met
  `ADMIN_SETUP_TOKEN`; sluit zichzelf), `/beheer/uitnodiging/<sleutel>`,
  `/beheer/beheerders` (recht "beheerders": uitnodigen, rol, uitschakelen,
  toegang opnieuw instellen) en `/beheer/account` (sessies, overal
  uitloggen, nieuwe herstelcodes). Telefoon kwijt: inloggen met een
  herstelcode, of een andere eigenaar stelt de toegang opnieuw in. Het
  logboek toont de naam van de beheerder.
- **Alles kwijt en geen andere eigenaar** (gebouwd 2026-11-24, D-07): de
  eigenaar draait `pnpm admin:herstel` met de live databasegegevens als
  `LIVE_DATABASE_*` en `ADMIN_RECOVER_EMAIL` in `.env`. Wachtwoord, app, herstelcodes en
  sessies van dat eigenaarsaccount worden gewist; de uitnodigingslink (48 uur,
  één keer) staat alleen in de terminal. Het account blijft, dus het logboek
  en de bestellingen blijven eraan hangen; in het logboek: "herstelscript".
  Daarna het IP-adres weer weghalen bij Remote MySQL en `LIVE_DATABASE_*`
  weer leegmaken.

---

## Menu (WZ-7)

Vijf groepen: Overzicht; Verkoop (bestellingen, retouren, facturen); Winkel
(prijzen, kortingen, productteksten, beoordelingen); Cijfers (statistieken,
logboek); Instellingen (beheerders, voorbeeldmails, mijn account, uitloggen).
Wie een recht niet heeft, ziet de link niet (`src/components/admin/nav.ts`);
elke pagina controleert het recht zelf. Vanaf 1024 px staat het menu links,
daaronder achter de knop "Menu".

**Overige schermen (WZ-7, deel 2).** Wat zelden nodig is staat dicht en blijft
op dezelfde pagina:

- Facturen: zoeken, de maand, de btw per maand, onderaan de voorbeeld-PDF's.
- Voorbeeldmails: elke mail klapt open; de eerste staat open.
- Kortingen: twee delen, "Acties" en "Kortingscodes". Eerst wat loopt; het
  formulier en de afgelopen regels achter een knop.
- Productteksten: op een telefoon een blok per artikel. De Engelse velden
  staan dicht zolang ze leeg zijn; ze worden wel meegestuurd.
- Beoordelingen: een lage score (1 of 2) zonder antwoord heet "Nog niet
  beantwoord".
- Statistieken: "Per dag" klapt open. Logboek: de gewijzigde velden staan onder
  "Details". Beheerders: "Iemand uitnodigen" klapt open.

## Hoe een beheerscherm eruitziet

Dit is bewust anders dan de winkel. De winkel verleidt, het paneel werkt.

- **Dicht op elkaar.** Een tabel met twintig regels op een scherm, geen kaart
  per bestelling met veel wit eromheen.
- **Cijfers in kolommen** die uitlijnen (`tabular-nums`). Bedragen rechts.
- **Status als chip met een woord**, niet alleen een kleur.
- **Gevaarlijke knoppen zien er anders uit** en staan niet naast een knop die
  je vaak gebruikt. Terugbetalen, annuleren, verwijderen en afwijzen vragen
  een bevestiging waarin staat wát er gaat gebeuren, op welk object — en bij
  geld: hoeveel. De volledige eisen (recht, reden, audit, idempotentie):
  `.claude/rules/beveiliging.md` § Destructieve en financiële handelingen.
- **Geen merkaccent voor statussen.** Het accent is van de winkel; een
  statuskleur die eruitziet als een knop is verwarrend.
- **Eén taal.** Een paneel voor één persoon hoeft niet tweetalig te zijn.

### Formulieren die gebruikt worden

- **Een mislukt formulier houdt zijn waarden.** Niets is irritanter dan
  opnieuw invullen omdat één veld fout was. Dit gaat vaak stuk zonder dat
  iemand het merkt — controleer het expliciet.
- Na een geslaagde handeling: een melding die zegt wat er gebeurd is, en een
  scherm dat ververst is. Geen scherm dat nog de oude toestand toont.
- Een knop die iets verstuurt is tijdens het versturen uitgeschakeld en zegt
  dat hij bezig is. Twee keer klikken mag nooit twee handelingen opleveren.
- Fouten in gewone taal: "Het bedrag moet tussen € 0,01 en € 5,94 liggen" in
  plaats van "validatiefout".

### Op een telefoon

De eigenaar krijgt de bestelmelding op zijn telefoon en kijkt daar als eerste.
Minstens moeten werken: de bestelling bekijken, zien of de inkoop gelukt is,
en een retour afhandelen. Een tabel die op een telefoon uit beeld loopt is daar
onbruikbaar — laat kolommen vallen of zet een rij als blok onder elkaar, in
plaats van horizontaal te scrollen. Dat geldt vanaf 320 px breed; knoppen,
velden en losse links zijn minstens 44 px hoog.

---

## Lessen uit een ander paneel

Uit een bouwbeschrijving van een paneel dat al draait (aangeleverd door de
eigenaar, 2026-10-12). Elk punt is daar één keer misgegaan.

- **Een werkende sleutel is geen werkende kassa.** Toets of een dienst echt
  werkt, niet of er een sleutel staat: Mollie zette daar na een wijziging bij
  de KvK elke methode op "wordt geverifieerd", en twee weken lang stond er een
  betaalknop die niets deed. Hier: `src/lib/payments/health.ts` vraagt Mollie
  welke methodes werken (vijf minuten bewaard), `src/lib/catalog/bigbuy/health.ts`
  leest de stand van de sleutel uit de calls die de catalogus toch al doet.
  Onderscheid: geen sleutel / geweigerd / onbereikbaar / werkt maar doet
  niets. Een rode melding voor iedereen, ongeacht rol, en de klant hoort het
  op de afrekenpagina vóórdat er iets is ingevuld. **Een afgevangen fout ziet
  eruit als een lege toestand.**
- **Een losse route erft geen beveiliging van een layout.** Een factuur-PDF
  die alleen toetste "is er iemand ingelogd" liet iedereen met een account
  facturen ophalen door te tellen. Elke pagina, server action en route
  handler roept zelf `requirePage` of `requireAction` aan
  (`src/lib/admin/access.ts`).
- **Niet ophalen is iets anders dan verbergen.** Wat iemand niet mag zien,
  haalt de server niet op; anders zit het toch in de pagina-data.
- **Een cast is geen validatie.** `selectRows<AdminRow>` belooft een vorm die
  niemand controleert: een SELECT die een nieuwe rechtenkolom niet noemde,
  maakte daar iedereen stil tot de minst bevoorrechte rol. Rijen die over
  rechten gaan: valideren, en luid falen.
- **De laatste actieve eigenaar kan zichzelf niet degraderen of
  uitschakelen.** Bouw dat als eerste, niet als laatste (fase 6a).
- **De rechtenlijst raakt de database niet** (`src/lib/admin/permissions.ts`):
  een knop in de browser mag hem importeren zonder een databasedriver mee te
  trekken. Typecheck en lint zien dat niet; alleen de pagina openen of bouwen.

Waar die beschrijving afweek van de regels van WonZo, gelden de regels van
WonZo (gemeld aan de eigenaar, 2026-10-12): terugbetalen legt eerst de
intentie vast en dan pas Mollie (`docs/PAYMENTS.md`), niet "eerst de
betaaldienst"; de limiet op inloggen staat in de database, niet in het
geheugen van één proces; een gebruikte 2FA-code wordt geweigerd; zoeken op
mailadres gaat met POST, zodat het adres niet in een URL en een log komt; en
een bezoekerstrechter blijft weg zolang D-10 er niet over beslist heeft (zie
hieronder).

---

## Statistieken

**Gebouwd (2026-10-15, D-10):** `/beheer/statistieken`, recht
"statistieken" (eigenaar en marketing): paginaweergaven per dag en de meest
bekeken pagina's over 7, 30 of 90 dagen. Geteld op de eigen server, zonder
cookies en zonder iets over de bezoeker (`src/lib/stats.ts`).

## Wat er bewust niet in hoort

- **Analyses die niemand gebruikt.** Bezoekersaantallen, conversiegrafieken,
  een verkooptrechter: mooi, en geen enkele handeling volgt eruit. Komt er
  vraag naar, dan bouw je het dan.
- **Rechtstreeks in de database kunnen.** Een paneel dat willekeurige
  wijzigingen toestaat omzeilt elke regel die je in code hebt gezet.
- **Een knop die opnieuw bestelt bij de leverancier.** Inkopen gebeurt
  automatisch, één keer per betaalde bestelling. Na 24 uur weigeringen keurt
  de eigenaar de terugbetaling goed of kiest hij "opnieuw proberen" (D-04,
  2026-11-17): dat is dezelfde inkooporder met
  hetzelfde ordernummer bij BigBuy, nooit een tweede bestelling. Een knop
  "nieuwe bestelling bij BigBuy" komt er niet: die wordt een keer per ongeluk
  geraakt.
