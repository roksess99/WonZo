# WZ-2 — SEO, AEO en GEO: spec

Branch `feature/wz-2-seo-aeo-geo` (bovenop WZ-1). Datum 2026-12-12. Rol: SEO/AEO/GEO-specialist; dit document bevat geen applicatiecode.

Bronnen: `src/lib/seo.ts`, `src/lib/structured-data.ts`, `src/lib/llms.ts`, `src/lib/sitemap.ts`, `src/app/robots.ts`, `src/app/[lang]/layout.tsx`, de analyse van de Analyst en `curl` op `localhost:3000` (geen verzoeken naar wonzo.nl). Beslissingen: D-02, D-07, D-12, D-35, D-38, D-39. Er is geen nieuwe dependency nodig.

Labels: type = **code**, **inhoud** (teksten in `messages/`) of **eigenaar**.

## Doel, doelgroep, zoekintentie

- Doel: een pagina krijgt de juiste titel en description, een logische kopstructuur, markup die klopt met de pagina, en antwoorden die een zoek- of AI-assistent letterlijk kan overnemen.
- Doelgroep: Nederlandse consumenten (EN onder `/en`).
- Intentie per type: categorie = commercieel/oriënterend; gids = informatief (D-38); product = transactioneel; `/zo-werkt-wonzo` en `/retour` = informatief/vertrouwen (navigatie bij vragen als "is wonzo betrouwbaar", "wie zit erachter").

## Gemeten (lokaal, 2026-12-12)

- `/nonexistent-xyz`: HTTP 404 en `noindex`, maar `<title>WonZo — Slim spul voor thuis</title>` en de description van de startpagina. Er is geen canonical.
- `/wonen`: 1.968.608 bytes HTML, 285 `<h2>`, 0 `<h3>`. De description is 69 tekens ("Opbergen, meubels, decoratie en alles voor de keuken en de tafel.").
- `/zoeken?q=a`: `noindex` én canonical én hreflang naar `/zoeken`.
- `/sitemap.xml`: 728 `<loc>`, 684 `lastmod` (mock of dev-database; de verhouding is niet gecontroleerd tegen de live catalogus).
- `/robots.txt`: `Allow: /`, `Disallow: /beheer`, `Disallow: /api/`, sitemap. Geen AI-botregels.
- Niet gemeten: Core Web Vitals, de live-HTML (IP-blokkade), Search Console.

## Geverifieerd bij Google (2026-12-12, WebFetch)

- **FAQ-resultaten bestaan niet meer.** Google schrijft: "This feature will no longer appear in Google Search starting May 7, 2026", en later dat de documentatie is verwijderd. `FAQPage` levert dus geen Google-rich-result op. Het blijft geldig schema.org; een effect op AI-antwoorden is niet bewezen (`AANNAME`).
- **Organization**: `hasMerchantReturnPolicy`, `hasShippingService`, `sameAs`, `contactPoint` en `telephone` zijn "recommended", niet verplicht. "if applicable" geldt voor alle vijf. `OnlineStore` is het aanbevolen subtype voor e-commerce.
- **Paginering**: elke pagina een eigen URL (bijv. `?page=n`), een eigen canonical ("Don't use the first page … as the canonical page"), `<a href>`-links, `rel=prev/next` wordt niet meer gebruikt. Load-more en oneindig scrollen werken alleen als de inhoud ook via crawlbare links bereikbaar is. Gefilterde of anders gesorteerde URL's: `noindex` of robots.txt.

---

## P1 — fout of regelbreuk

### S-01 — 404-pagina heeft titel en description van de startpagina · code

- **Waar**: `src/app/[lang]/not-found.tsx:8-24` (geen metadata); de titel komt uit `src/app/[lang]/layout.tsx:44-45`.
- **Voorstel**: geef de 404 een eigen titel en description in `messages/` (`notFound.metaTitle` en `notFound.metaDescription`, NL en EN), bijvoorbeeld "Pagina niet gevonden | WonZo". Houd `noindex` en de 404-status. Controleer in `node_modules/next/dist/docs/` of `not-found` een `metadata`-export toelaat. Zo niet, render `<title>` en `<meta name="description">` in het component (React 19 hoist die; `AANNAME`, meten). Geen canonical en geen hreflang op de 404.
- **Acceptatie**: `curl -s localhost:3000/nonexistent-xyz` geeft status 404, `<title>` ongelijk aan die van de startpagina, `noindex`, en zowel in `/en/nonexistent` als `/nonexistent` een titel in de eigen taal. Een unit- of e2e-test controleert dat de titel van de 404 afwijkt van de titel van `/`.

### S-02 — Kopstructuur van categorie en zoeken (gevolg van WZ-1, G9) · code

- **Probleem**: `src/components/catalog/Listing.tsx:172` geeft `headingLevel="h2"`. Op `/wonen` zijn dat 285 `<h2>`, en de echte sectiekoppen (`about-category`, `about-buying`, `CategoryPage.tsx:92,99`) verdwijnen tussen de kaarten. Voor een koppenlijst (schermlezer, "koppen" in een browser, crawler) is dat ruis: de pagina heeft in feite geen structuur meer.
- **Beoordeling van de opties**:
  - (a) Kaarten h2 laten staan: voldoet aan WCAG 1.3.1 (geen sprong), maar maakt het kopoverzicht onbruikbaar. Afgewezen.
  - (b) Kaarten h3 onder een h2-sectiekop vóór het raster: structuur h1 > h2 "Producten" > h3 per kaart, daarna h2 "Waar let je op" enzovoort. Geen sprong, en de echte secties zijn weer terug te vinden. **Gekozen.**
  - (c) Kaarttitels geen kop maar een link met `aria-label`: verliest de kopnavigatie per product. Afgewezen.
- **Voorstel**:
  1. Voeg een zichtbare `<h2>` toe als eerste kind van de resultatenkolom in `Listing.tsx` (boven de resultaatregel, `Listing.tsx:141`). Tekst via `messages/`: op categorie en subcategorie "Alle producten in {naam}" (naam = `title` uit `CategoryPage.tsx:39`), op zoeken "Zoekresultaten". Geef een prop `heading: string` aan `Listing`; de aanroepers (`CategoryPage.tsx:26`, de zoekpagina) vullen die in. Zichtbaar, geen `sr-only`: dan is er niets verborgen tekst, en een zienende gebruiker ziet dezelfde structuur.
  2. `ProductGrid` krijgt standaard `headingLevel="h3"` (dat is al de default, `ProductGrid.tsx:11`). Haal `headingLevel="h2"` weg in `Listing.tsx:172`. De prop `headingLevel="h2"` blijft bestaan voor een raster direct onder een h1 elders (nu: controleer of dat voorkomt; zo niet, verwijderen is een aparte opschoning).
  3. De h2 staat buiten de `Suspense` van de producten, zodat hij in de eerste HTML zit (`.claude/rules/frontend.md` § Componenten: statische inhoud in de eerste HTML). Alleen de resultaatregel met aantal komt uit de data.
- **Acceptatie**: op `/wonen` en een subcategorie, `/zoeken?q=a`, NL en EN: precies één `<h1>`; het aantal `<h2>` is ≤ 4 (nu 285); elke kaarttitel is `<h3>` en komt na de h2 "Alle producten …"; geen kop springt meer dan één niveau omlaag. Dat laatste is dezelfde toets als de WZ-1-e2e-test (geen kopsprong), die dus groen moet blijven: h1 → h2 → h3 en h3 → h2 (terug omhoog) zijn toegestaan. Voeg aan die e2e-test een controle toe op `/wonen`: "de h2 'Waar let je op …' staat in de koppenlijst en de koppenlijst heeft ≤ 4 h2".
- **Samen met paginering** (S-04): de h2 kan de paginering noemen ("Pagina 2 van 6"), maar nooit in de h2-tekst zelf, zodat de kop stabiel blijft.

---

## P2 — duidelijke winst

### S-03 — Meta descriptions van categorieën zijn te kort (G3) · inhoud + code

- **Waar**: `src/app/[lang]/[category]/page.tsx:17` gebruikt `c.intro` (44–69 tekens). De subcategoriepagina gebruikt vermoedelijk `subcategoryIntros` (niet gelezen; meten).
- **Probleem**: een zin van 69 tekens is een zin zonder verkoopinformatie. Doel 120–155 tekens (`metaDescription()` in `src/lib/seo.ts:58` kapt op 155).
- **Voorstel**: nieuwe sleutel `metaDescription` per hoofdcategorie en subcategorie in `messages/` (NL en EN), met dezelfde bedragen als de pagina via `t()` en `shippingPolicy` (nooit hardgecodeerd). De zichtbare intro blijft kort. Voorbeeld NL voor Wonen: "Opbergers, meubels, decoratie, keukengerei en servies voor in huis. Prijzen incl. btw, gratis verzending vanaf {freeFrom} en {days} dagen bedenktijd." (ongeveer 140 tekens; precieze lengte meten). Dit zijn alleen feiten die de pagina zelf ook noemt (D-13, `docs/ONDERZOEK.md`): geen "beste" of "goedkoopste" (niet te bewijzen).
- **Acceptatie**: een unit-test over alle categorieën en subcategorieën in beide talen: `120 ≤ lengte ≤ 155`, uniek per pagina, en geen sleutel gelijk aan de `intro`. `curl` toont de nieuwe description.

### S-04 — Paginering van categoriepagina's (besluit-voorstel D-40) · code, eigenaar kiest

Zie het aparte hoofdstuk **Besluit-voorstel paginering** hieronder.

### S-05 — Organization-markup uitbreiden (G5, G6, G8) · code, gedeeltelijk inhoud/eigenaar

- **Waar**: `src/lib/structured-data.ts:20-36`.
- **Voorstel** (alleen wat waar is en wat de eigenaar levert):
  - `hasMerchantReturnPolicy` op de Organization, gelijk aan die van het product (`structured-data.ts:78-84`): `merchantReturnDays` = `WITHDRAWAL_DAYS`. Hergebruik één functie `returnPolicyJsonLd()` voor beide. Google noemt dit "recommended" op Organization.
  - `hasShippingService` (`ShippingService`) met de verzendregel uit `shippingPolicy` (€ 5,95, gratis vanaf € 50; grote artikelen per stuk, dus niet beloven wat niet geldt). Het exacte schema voor `ShippingService` (met `ShippingConditions`) moet bij bouwen worden gecontroleerd op schema.org (`AANNAME`: niet gelezen). Is het schema te omslachtig voor de regel "grote artikelen per stuk", laat het dan weg: het product draagt de echte verzendkosten al.
  - `sameAs`: **alleen met echte profielen**. Geef de eigenaar de vraag (open vraag O-1). Zolang er niets is, geen `sameAs` en geen verzonnen URL.
  - `contactPoint` (`ContactPoint`, `contactType: "customer service"`, `email`, `availableLanguage: ["nl","en"]`): `email` bestaat (`company.email`). `telephone` en `hoursAvailable` alleen met een door de eigenaar bevestigde waarde (O-2). Het contactformulier of de contactpagina staat op `/contact`; gebruik die URL als `url`.
  - **Niet** toevoegen: `WebSite` met `SearchAction`. Google heeft de sitelinks-zoekbox stopgezet (uit geheugen, `AANNAME`, niet opnieuw gelezen); `/zoeken` is `noindex`. Een `WebSite`-object met alleen `name` en `url` is toegestaan maar levert niets op: P3.
- **Acceptatie**: JSON-LD van de startpagina valideert in de Rich Results Test en Schema.org Validator (handmatige controle door de eigenaar of Engineer; niet geautomatiseerd). Een unit-test controleert: `hasMerchantReturnPolicy.merchantReturnDays === WITHDRAWAL_DAYS`, geen `sameAs` zolang de lijst leeg is, geen `telephone` zonder waarde in `company`.

### S-06 — Eén bron voor bedrijfsfeiten (`companyFacts`) · code

- **Waar**: `companyFacts()` staat in `src/lib/llms.ts:20-29` en wordt ook geïmporteerd door `src/app/[lang]/zo-werkt-wonzo/page.tsx:7`. Een pagina die van een llms-module afhangt is de verkeerde richting.
- **Voorstel**: verplaats naar `src/lib/company-facts.ts` (pure functie, geen I/O). Breid uit met: handelsnaam, rechtsvorm "eenmanszaak" (alleen zoals `docs/PRIVACY.md`/D-10 het vastlegt), KvK, btw, adres, e-mail, bedenktijd, verzendkosten, gratis-grens, levertijdbereik als een standaardtekst, land van verzending (uit `SHIPS_FROM`). Gebruik die functie in: `organizationJsonLd`, `llmsText`, `/zo-werkt-wonzo`, `/retour`, `/contact` en de meta descriptions van S-03. Elk cijfer dat in meer dan één tekst staat komt hier vandaan.
- **Acceptatie**: `grep` toont geen tweede plek met `5,95`, `50` of `14 dagen` buiten `messages/` en de pricing-bron; een unit-test bouwt de llms-tekst, de Organization-markup en de hoofdtekst van `/zo-werkt-wonzo` en controleert dat ze dezelfde bedragen noemen.

### S-07 — `llms.txt` uitbreiden (llms.txt-gap) · code

- **Waar**: `src/lib/llms.ts:52-53` somt alleen hoofdcategorieën op.
- **Voorstel**: voeg per hoofdcategorie de subcategorieën toe (de URL's en namen uit `assortment`, zoals `sitemap.ts:50-53`), en een kort blok "Veelgestelde vragen" met links naar `/zo-werkt-wonzo` en `/retour` plus één zin per onderwerp uit `companyFacts` (bezorging, verzendkosten, retour, bedenktijd). Geen productenlijst (wisselt per nacht, en staat al in de sitemap). Google gebruikt het bestand niet voor ranking; andere systemen mogelijk (`AANNAME`, bestaande tekst in `llms.ts:3`). Houd het bestand onder ongeveer 6 KB.
- **Acceptatie**: `curl localhost:3000/llms.txt` bevat elke subcategorie-URL uit `assortment` (test vergelijkt aantallen) en geen enkele URL die 404 geeft (test loopt de sitemap-paden langs).

### S-08 — Citeerbare definitie "Wat is WonZo" (AEO/GEO) · inhoud

- **Waar**: `/zo-werkt-wonzo` heeft al `aboutTitle`/`aboutText` (`page.tsx:31`), de eerste sectie met de kop uit `h.aboutTitle`.
- **Voorstel**: maak de eerste sectie een **zelfstandige definitie** van twee tot drie zinnen die ook buiten de pagina klopt: wie (handelsnaam en rechtsvorm, plaats), wat (spullen voor huis, tuin, sport en dieren), voor wie (Nederland, bezorging, prijzen in euro incl. btw), hoe (bestellen bij WonZo, de winkel koopt bij een leverancier in en laat bezorgen — in lijn met wat er al wordt gezegd, zoals de eigenaar die tekst heeft goedgekeurd), en een datum "Bijgewerkt op {datum}" uit één constante. De kop wordt de vraag: "Wat is WonZo?". De tekst blijft feitelijk (geen superlatieven, D-35). Stel de definitie ook boven aan `llms.txt` (staat er al in `nl.llms.about`) en gebruik dezelfde tekst als `description` van de Organization in JSON-LD, zodat ze niet kunnen uiteenlopen.
- **Acceptatie**: de eerste `<p>` onder de h2 "Wat is WonZo?" bevat handelsnaam, plaats, KvK en de belangrijkste voorwaarden, en staat in de HTML van `curl` (niet na JavaScript). `Organization.description` is gelijk aan de tekst (test).

### S-09 — Vraag-en-antwoordkoppen op `/zo-werkt-wonzo` en `/retour` (AEO) · inhoud

- **Waar**: `src/app/[lang]/zo-werkt-wonzo/page.tsx:30-52` (zes blokken met h2), `/retour`.
- **Voorstel**: formuleer de h2's als de vraag die een klant stelt ("Waar komen de spullen vandaan?", "Hoe lang duurt bezorging?", "Wat kost verzending?", "Kan ik retourneren?"), met direct onder de kop een antwoord van één tot twee zinnen met het cijfer (bedrag, dagen), daarna pas de uitleg. De antwoorden komen uit `companyFacts` en `shippingPolicy`. Voeg bij retourneren een stappenlijst (`<ol>`) toe als `/retour` de stappen al zo noemt.
- **Acceptatie**: elke h2 op beide pagina's eindigt op een vraagteken, en de eerste alinea eronder bevat een getal of een ja/nee-antwoord (handmatige controle; een test controleert alleen de vraagtekens).

---

## P3 — nice-to-have

### S-10 — `FAQPage` op `/zo-werkt-wonzo` · code (optioneel)

- Google toont geen FAQ-resultaten meer (zie boven). Dus: geen SEO-rendement. Voor AI-assistenten onbewezen (`AANNAME`).
- Als er toch markup komt: alleen op `/zo-werkt-wonzo`, omdat de pagina in de kern een lijst van vragen en antwoorden is (regel `frontend.md`: "Een vragenlijst hoort bij de pagina waar de vragen de hoofdinhoud zijn"). Niet op `/retour` (dat is een formulier), niet op categorie, product of gids. De `name` en `text` komen uit exact dezelfde strings als de zichtbare koppen en alinea's van S-09 (één lijst, twee uitvoeren), zodat ze niet kunnen verschillen.
- **Acceptatie**: de JSON-LD bevat evenveel `Question`s als er zichtbare vraagkoppen zijn, en elke `acceptedAnswer.text` komt woordelijk voor in de HTML (test).
- Aanbeveling: wachten tot er een meting is die een effect laat zien, of de eigenaar het wil. Zonder voordeel is het onderhoud meer dan de winst.

### S-11 — Noindex-pagina's zonder canonical en hreflang (G2) · code

- **Waar**: `src/app/[lang]/zoeken/page.tsx:20`, `winkelwagen/page.tsx:17`, `afrekenen/page.tsx:19` roepen `pageMetadata()` aan en voegen daarna `robots: { index: false }` toe. `curl` laat zien dat `/zoeken` daardoor een canonical én vier hreflang-links heeft.
- **Probleem**: laag risico, maar hreflang en canonical horen op indexeerbare pagina's; op een noindex-pagina zijn ze zinloos (Google noemt hreflang "voor indexeerbare pagina's", niet opnieuw gelezen: `AANNAME`).
- **Voorstel**: voeg aan `pageMetadata` een optie `{ noindex: true }` toe die alleen `title`, `description` en `robots` teruggeeft (geen `alternates`, geen `openGraph`). De drie routes gebruiken die optie. De `bestelling/[token]` en `beoordelen/[token]` doen het al zonder.
- **Acceptatie**: `curl` op `/zoeken?q=a`, `/winkelwagen`, `/afrekenen`: `noindex` aanwezig, geen `rel="canonical"`, geen `rel="alternate"`. Een unit-test op `pageMetadata` met `noindex`.

### S-12 — Sitemap-inhoud controleren (G4) · code (test) + eigenaar (Search Console)

- **Waar**: `src/lib/sitemap.ts`.
- **Gemeten**: 728 locs, 684 lastmod. Lokale data; de verhouding is niet representatief voor de live site.
- **Voorstel**: een test die de sitemap leest en controleert: (1) geen URL met `noindex` (zoeken, winkelwagen, afrekenen, bestelling, beoordelen, `/beheer`, `/api`); (2) elke `<loc>` geeft 200 en heeft dezelfde canonical (steekproef van bijvoorbeeld 20 per type, tegen de lokale server); (3) geen uitverkocht product (D-02); (4) elke NL/EN-entry heeft wederzijdse hreflang; (5) geen `lastmod` in de toekomst. Eigenaar: na livegang de sitemap indienen in Search Console en Bing Webmaster Tools en de dekking bekijken.
- **Acceptatie**: de test staat in `tests/`, draait in `pnpm test`, en faalt als een pad uit de sitemap een 404 of `noindex` geeft.

### S-13 — AI-crawlers in `robots.ts` · eigenaar kiest (zie besluiten)

- **Waar**: `src/app/robots.ts:10`: één regel voor alle bots. Dit is al een bewuste keuze (commentaar in het bestand: "Every other crawler, search and AI alike, may read the shop", GEO-analyse 2026-11-21). Geen wijziging zonder besluit. Zie O-5.

### S-14 — `WebSite`-markup · weglaten

- Geen `SearchAction` (zie S-05). Alleen `WebSite` met naam en URL is mogelijk maar levert niets op. Niet bouwen.

---

## Besluit-voorstel paginering (D-40, status OPEN tot de eigenaar kiest)

**Probleem** (gemeten): `/wonen` is 1,97 MB HTML en 285 kaarten in één DOM (live 1,3 MB). Dat drukt LCP en INP op mobiel en groeit mee met de catalogus. Het budget (`frontend.md`: LCP < 2,5 s) is niet gemeten; dit is een risico, geen bewijs.

| | A. Pagina's met `?pagina=N` | B. Eerste 48 + "Meer laden" (client) | C. Alles op één pagina (nu) |
|---|---|---|---|
| Crawl | Elke pagina een eigen URL en `<a href>`; Google beveelt dit aan. Producten blijven via sitemap en pagina's bereikbaar | Alleen te crawlen als er daarnaast `<a>`-links naar vervolgpagina's staan; anders ziet Google alleen de eerste 48 (Google klikt geen knoppen) | Alles in één crawl, maar 2 MB per bezoek van de crawler |
| a11y | Eenvoudig: `<nav aria-label>` met `aria-current="page"`, volledige paginalading, focus gaat naar boven, geen dynamische updates. Kopstructuur per pagina gelijk | Moeilijker: een statusmelding voor nieuw geladen items, focusbeheer op het eerste nieuwe item, toetsenbordval op de knop; WCAG 4.1.3 (statusmeldingen) vraagt `role="status"` | Geen extra werk; wel veel tabstops en een lange koppenlijst (S-02 verhelpt de koppen) |
| UX | Terugknop en delen werken, positie blijft behouden; een extra klik per 48 producten; sorteren en filteren behouden de pagina niet vanzelf (naar pagina 1 resetten) | Soepel, maar de terugknop verliest de geladen items zonder extra code; deelbaar alleen met de eerste pagina | Geen klik; zware pagina; filteren doet het werk al op de server |
| Bouw | Server-side, past bij "server-rendered tenzij interactie nodig is"; pure functie in `src/lib/catalog/query.ts` voor het venster | Client-component, meer code, nieuw gedrag om te testen | Geen |

**Aanbeveling: A.** Pagina's van 48 stuks (deelbaar door 2, 3 en 4 kolommen, dus geen halve rij in het raster volgens `frontend.md` § Layout).

Regels voor de Engineer, na akkoord van de eigenaar:

1. Parameter `pagina` (NL en EN gelijk, want parameters zijn geen woorden in de URL: lijn met bestaande `parseListingQuery`; het is een bestaande conventie te controleren in `src/lib/catalog/query.ts`).
2. **Canonical**: pagina 1 = het pad zonder parameter. Pagina N > 1 zonder filter of sortering = `…?pagina=N` met een eigen canonical (niet naar pagina 1). Zodra een filter, sortering of zoekterm actief is: canonical naar het pad zonder parameters (zoals nu) én `noindex,follow` op die varianten (Google: gefilterde en anders gesorteerde URL's niet indexeren).
3. Titel en description bevatten bij N > 1 " — pagina N" zodat ze uniek blijven; de h1 en de h2 uit S-02 blijven gelijk.
4. `<nav aria-label="Paginering">` met `<a>` naar vorige, volgende, eerste, laatste en de nabije nummers; `aria-current="page"`; elke link minimaal 44 px (`min-h-11`); in tekst "Pagina 2 van 6". Geen `rel=prev/next` nodig (Google gebruikt het niet meer).
5. De resultaatregel (`role="status"`) zegt "285 producten, pagina 2 van 6".
6. Een pagina buiten bereik (`?pagina=99`) geeft een lege staat met link naar de laatste pagina. Een echte 404 is hier lastig: de telling zit in de `Suspense`-data (zie `.claude/rules/frontend.md`: 404 niet via een laadgrens). Als `generateMetadata` de catalogus goedkoop kan lezen: dan `noindex` voor die pagina; anders: accepteren (`AANNAME`, meten).
7. De sitemap bevat alleen pagina 1 (de producten zelf staan er al in).
8. Een bestaande test voor de lijstpagina's (WZ-1, "geen kopsprong", focus) blijft groen en krijgt een geval voor `?pagina=2`.

**Acceptatie**: `/wonen` levert ≤ 48 kaarten en ≤ 400 KB HTML (doel; meten, geen belofte); `/wonen?pagina=2` heeft canonical met `?pagina=2`; `/wonen?pagina=2&merk=x` heeft canonical zonder parameter en `noindex`; alle kaarten zijn via `<a href>` bereikbaar vanaf pagina 1 in één klik per 48 producten.

---

## Specificatie voor de Engineer (samenvatting)

| Item | Bestand | Wat |
|---|---|---|
| S-01 | `not-found.tsx`, `messages/*.json` | eigen titel/description, `noindex` blijft |
| S-02 | `Listing.tsx:141,172`, `CategoryPage.tsx`, zoekpagina, `messages/` | h2 "Alle producten in …", kaarten h3 |
| S-03 | `[category]/page.tsx:17`, subcategoriepagina, `messages/` | `metaDescription` per pagina, test op lengte |
| S-05 | `structured-data.ts:20-36` | `hasMerchantReturnPolicy`, `contactPoint`, `sameAs` (alleen met input) |
| S-06 | nieuw `src/lib/company-facts.ts` | verplaatsen en uitbreiden |
| S-07 | `llms.ts:52-53` | subcategorieën, FAQ-blok |
| S-11 | `seo.ts:68` | `noindex`-optie zonder canonical/hreflang |

JSON-LD-voorbeeld (Organization, uitsluitend velden die nu bestaan; `sameAs` en `telephone` pas na O-1 en O-2):

```json
{
  "@context": "https://schema.org",
  "@type": "OnlineStore",
  "@id": "https://wonzo.nl/#organization",
  "name": "WonZo",
  "legalName": "<company.legalName>",
  "url": "https://wonzo.nl/",
  "email": "<company.email>",
  "description": "<dezelfde tekst als de definitie op /zo-werkt-wonzo>",
  "hasMerchantReturnPolicy": {
    "@type": "MerchantReturnPolicy",
    "applicableCountry": "NL",
    "returnPolicyCategory": "https://schema.org/MerchantReturnFiniteReturnWindow",
    "merchantReturnDays": 14,
    "returnMethod": "https://schema.org/ReturnByMail"
  },
  "contactPoint": {
    "@type": "ContactPoint",
    "contactType": "customer service",
    "email": "<company.email>",
    "url": "https://wonzo.nl/contact",
    "availableLanguage": ["nl", "en"]
  }
}
```

Sitemap en robots: geen codewijziging nodig behalve S-12 (test) en een eventueel besluit in O-5. Redirects: geen nieuwe, behalve dat een wijziging van productnamen door de eigenaar (D-07) het adres wijzigt met een 308 (bestaand gedrag).

## Contentbrief (S-08, S-09)

- **Vragen** (kopstructuur `/zo-werkt-wonzo`): Wat is WonZo? · Waar komen de spullen vandaan? · Hoe lang duurt bezorging? · Wat kost verzending? · Wat als iets niet meer op voorraad is? · Kan ik retourneren?
- **Kernantwoorden** (cijfers uit `companyFacts`, nooit uit de tekst): verzendkosten € 5,95, gratis vanaf € 50, grote artikelen per stuk; bedenktijd 14 dagen; leverbereik zoals de pagina het nu geeft.
- **Interne links**: van de definitie naar `/contact`, `/algemene-voorwaarden`, `/retour`; van de verzendkoppen naar de gids `/gids/opbergen-en-organiseren`; terug vanuit de voettekst (bestaat).
- **Niet** schrijven: vergelijkingen met andere winkels (D-38), "beste", "goedkoopste", urgentie of schaarste (D-35), sterren of cijfers over tevredenheid (D-12).
- Datum "Bijgewerkt op …" alleen als hij uit één constante komt (zoals `LEGAL_UPDATED`), niet met de hand per pagina.

## Meetplan

| KPI | Nulmeting | Tool | Frequentie |
|---|---|---|---|
| Geïndexeerde pagina's vs. sitemap | niet gemeten | Search Console (Pagina's), Bing WMT | wekelijks eerste maand, daarna maandelijks |
| Weergaven en klikken op categoriepagina's | niet gemeten | Search Console (Prestaties) | maandelijks |
| Ontdekking en crawl door Googlebot/bingbot (403-probleem) | 403 gemeld in de audit van 2026-12-08, niet nagemeten door ons | Search Console "Live URL testen", Bing "URL-inspectie" | eenmalig, daarna na elke CDN-wijziging |
| HTML-grootte `/wonen` | 1,97 MB lokaal, 1,3 MB live (Analyst) | `curl -w %{size_download}` lokaal | bij elke release die de lijst raakt |
| Core Web Vitals (LCP, INP, CLS) | niet gemeten | Search Console (Core Web Vitals), PageSpeed Insights op de live URL | maandelijks |
| Eigen paginabezoeken per pagina | bestaat (D-10, eigen telling) | `/beheer` statistieken | maandelijks |
| AI-vermeldingen | niet gemeten | vaste lijst van 10 vragen ("is wonzo.nl betrouwbaar?", "wat kost verzending bij WonZo?", …) in een paar AI-assistenten, met datum en antwoord opgeslagen | maandelijks |

Beperking: er is geen officiële tool voor GEO. De vragenset is een steekproef, niet reproduceerbaar (antwoorden wisselen), en een uitkomst is geen bewijs van oorzaak. Een verwachting als "meer vermeldingen na S-08" is een hypothese; er worden geen beloftes gedaan over rankings.

## Eigenaarsacties (geen code)

1. Googlebot en bingbot krijgen 403 van de CDN (audit 2026-12-08): controleer in Search Console ("Live URL testen") en Bing Webmaster Tools en pas de botbescherming in hPanel aan (D-39).
2. `INDEXNOW_KEY` instellen op de live site (D-39). Alleen Bing, Yandex e.a., niet Google.
3. CSP afdwingen na een periode zonder meldingen (D-39; de regel `CSP_HEADER`).
4. Akkoord of afwijzing van de kortere productadressen (D-39).
5. Productnamen en inleidingen invullen in `/beheer/productteksten` (D-07). Zolang dat niet gebeurt is de productinhoud de tekst van de leverancier. Begin met de producten die het meest bekeken worden (`/beheer` statistieken).
6. De sitemap indienen in Search Console en Bing WMT.
7. Echte profielen en vermeldingen buiten de site (Google Bedrijfsprofiel? KvK-profiel, Thuiswinkel/keurmerk als dat er is): advies, geen code; alleen echte, bestaande profielen.

## Beslissingen voor de gebruiker

- **D-40 paginering** (aanbeveling A, 48 per pagina): kiezen, en bij akkoord vastleggen in `docs/DECISIONS.md` (Claude zet dit niet zelf op `DECIDED`).
- **AI-crawlers**: nu mogen alle bots alles lezen (`robots.ts:10`). Alternatief: specifieke bots toestaan of weigeren. Afweging: zichtbaarheid in AI-antwoorden tegen hergebruik van de tekst voor training. De gebruikersagent-namen (bijvoorbeeld GPTBot, ClaudeBot, Google-Extended, PerplexityBot, CCBot) staan in dit document niet geverifieerd (`AANNAME`): bij een besluit eerst per bot de actuele documentatie nalopen. Aanbeveling: niets veranderen tot er een reden is.
- **FAQPage-markup** (S-10): bouwen of niet. Aanbeveling: niet nu.

## Open vragen voor de eigenaar

- **O-1** `sameAs`: bestaan er echte profielen (Instagram, Facebook, LinkedIn, Google Bedrijfsprofiel, KvK-profiel, Trustpilot)? Geef de exacte URL's. Zonder antwoord komt er niets.
- **O-2** Telefoonnummer en openingstijden/bereikbaarheid voor `contactPoint`: bestaan die, en mogen ze publiek? Zonder antwoord alleen het e-mailadres.
- **O-3** Mag de rechtsvorm ("eenmanszaak", D-10) in de definitie en in `legalName` staan? Staat hij al zo in `company.ts`?
- **O-4** Paginering: A (pagina's), B (meer laden) of C (blijven)? Zie D-40.
- **O-5** AI-crawlers: alles toestaan (nu), selectief, of weigeren?
- **O-6** FAQPage-markup op `/zo-werkt-wonzo`: ja of nee?
- **O-7** Categorie- en subcategorie-descriptions (S-03): akkoord met de toon "feitelijk, met prijs en bedenktijd" en met de teksten zodra de Engineer ze voorlegt?
- **O-8** Is de bijgewerkt-datum op `/zo-werkt-wonzo` gewenst, en wie werkt hem bij?

## Niet geverifieerd / aannames

- `AANNAME`: `not-found.tsx` laat een `metadata`-export toe in Next.js 16.3; lees `node_modules/next/dist/docs/` voordat de Engineer bouwt.
- `AANNAME`: Google heeft de sitelinks-zoekbox stopgezet; niet opnieuw gelezen.
- `AANNAME`: hreflang en canonical horen alleen op indexeerbare pagina's; niet opnieuw gelezen.
- `AANNAME`: het exacte `ShippingService`-schema voor `hasShippingService` is niet gelezen.
- `AANNAME`: hoe de subcategoriepagina haar description vormt (niet gelezen).
- `AANNAME`: dat een eerlijke Q&A-structuur en een definitie vaker geciteerd worden is een hypothese; het effect is alleen met het meetplan te zien.
- Niet gemeten: Core Web Vitals, de live-HTML en -headers, 403 voor bots (IP-blokkade; niets naar wonzo.nl gestuurd), de live sitemap-verhouding.
- Bots-namen van AI-crawlers: niet geverifieerd.
