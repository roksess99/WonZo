# WZ-3 — SEO-, AEO- en GEO-onderzoek: wat nu nog het verschil maakt

- **Datum:** 2026-12-14
- **Branch:** `feature/wz-2-seo-aeo-geo` (WZ-2 is gecommit in `4357748`, niet uitgerold)
- **Type:** onderzoek en spec. Er is geen applicatiecode gebouwd.
- **Bronnen:** `wonzo.nl-audit/FULL-AUDIT-REPORT-2026-12-08.md`, `ACTION-PLAN-2026-12-08.md`, `docs/requirements/WZ-2_report-out.md`, `WZ-2_testrapport.md`, `docs/DECISIONS.md` (D-02, D-07, D-12, D-38, D-39, D-40), de code in `src/`.
- **Claimlabels:** `GEMETEN 2026-12-14` is een eigen meting op wonzo.nl (ongeveer 20 verzoeken, met een gewone browser-useragent, tussen de verzoeken door gewacht). `GEDOCUMENTEERD` komt van een officiële bron, op de datum genoemd. `AANNAME` is niet gemeten, ook alle zoekvolumes, posities en effecten.

---

## 1. Doel, doelgroep en zoekintentie

**Doel.** Zoekmachines en AI-assistenten vinden, begrijpen en kiezen WonZo voor een Nederlandstalige consument die spullen voor huis, tuin, sport en dieren zoekt.

**Zoekintentie per paginatype** (`AANNAME`: de intenties volgen uit het type pagina; er is geen zoekdata gemeten):

| Pagina | Intentie | Hoofdonderwerp |
|---|---|---|
| Productpagina (ongeveer 540 per taal, audit 2026-12-08) | transactioneel, met merk- en productnaamzoekopdrachten | het artikel zelf |
| Categorie en subcategorie | commercieel ("kruk kopen", "opbergbox") | het productsoort |
| Koopgids | informatief en commercieel ("hoe organiseer ik mijn kast") | een keuzevraag |
| `/zo-werkt-wonzo`, `/retour`, `/contact` | navigatie en vertrouwen; bron voor AI-antwoorden over WonZo | de winkel |

**Het kernprobleem.** Een nieuwe winkel zonder naam, zonder links en met 91 % productpagina's op leveranciersteksten, concurreert met winkels die precies dezelfde BigBuy-teksten tonen. Technisch is WonZo al goed. Wat ontbreekt: zichtbaarheid bij Google en Bing bevestigen, unieke inhoud op productniveau, en bewijs van buiten de site.

---

## 2. Stand van zaken: opgelost, open, nieuw

### 2.1 Wat live is en wat alleen in de repo staat

**Belangrijkste vaststelling: WZ-2 staat niet op de live site.** `GEMETEN 2026-12-14`:

| Waarneming live | Betekenis |
|---|---|
| `/wonen` is 1.334.025 bytes en bevat 0 keer `pagina=` | paginering (D-40) niet uitgerold |
| `/zo-werkt-wonzo` heeft de koppen "Wie zit er achter WonZo?", "Waar komen de producten vandaan?", "Hoe lang duurt het?", "Wat kost verzending?", "Wat je ziet, is leverbaar" | vraagkoppen en definitie uit WZ-2 (S-08, S-09) niet uitgerold |
| `llms.txt` noemt de hoofdcategorieën, maar geen subcategorie | S-07 niet uitgerold |
| `/nope-xyz` geeft 404 | de 404-titel uit S-01 kon ik niet meten (alleen de status) |

Alle WZ-2-winst is dus nog `GEBOUWD, NIET LIVE`. Uitrol (GATE 4) is de goedkoopste verbetering van dit document.

### 2.2 Overzicht

| # | Punt | Status 2026-12-14 | Bewijs |
|---|---|---|---|
| 1 | Googlebot en bingbot krijgen 403 van de CDN | **Open**, alleen de eigenaar kan het bevestigen | Googlebot-useragent: 403, GPTBot: 429 (`GEMETEN 2026-12-14`). Een nagemaakte Googlebot weigeren is normaal bij een CDN die op IP controleert; de echte bot kan 200 krijgen (`AANNAME`) |
| 2 | Productnamen en -inleidingen | **Gedeeltelijk.** Minstens één product heeft nu een eigen inleiding ("Een plaat van polypropyleen die je in een paar bewegingen dichtklapt…", `/product/kledingvouwer-innovagoods-39775`). Vier van vijf andere gemeten producten hebben nog de tekst van BigBuy | zie 3.4 |
| 3 | IndexNow | **Onbekend.** `/indexnow.txt` niet opnieuw gemeten (sleutel moest nog worden ingesteld); `GEMETEN 2026-12-14` laat wel nieuwe `lastmod`-data zien (zie 2.2 punt 6) | |
| 4 | Uitverkocht: pagina laten staan (D-02) | **Gebouwd en live**; niet apart gemeten | D-02 beslislog 2026-12-08 |
| 5 | Paginering, 404-titel, categorie-omschrijvingen, Organization-markup, `llms.txt`, vraagkoppen | **Gebouwd, niet live** | 2.1 |
| 6 | `lastmod` verschilt per product | **Gedeeltelijk.** 544 van 588 adressen hebben `lastmod`; 496 delen de seconde 2026-12-07T15:09:13.151Z, de rest verschilt (12-08, 12-12, 12-14) | sitemap, `GEMETEN 2026-12-14`. Eén bulkgebeurtenis (waarschijnlijk een prijsregel opslaan, `AANNAME`) is een echte wijziging, geen fout. Wel leert Google het veld negeren als dit zich herhaalt zonder zichtbare wijziging |
| 7 | CSP | Nog `Report-Only` (D-39), nonce werkt | headers, `GEMETEN 2026-12-14` |
| 8 | `http://www` in twee stappen | Open, CDN. `http://www.wonzo.nl/` geeft 301 | `GEMETEN 2026-12-14` |
| 9 | Core Web Vitals | **Nooit gemeten** (alleen TTFB en CLS). HTML TTFB 0,02 s bij de CDN-edge, foto via `_next/image` 0,29 s voor 74 kB | `GEMETEN 2026-12-14`; LCP en INP `AANNAME` |
| 10 | `handlingTime` in de verzendmarkering | Open (datacontract) | audit 2026-12-08 |

### 2.3 Wat live goed staat (niet opnieuw doen)

`GEMETEN 2026-12-14`: titel startpagina 51 tekens; één h1; canonical en hreflang (nl, en, x-default); `Product` met `Offer` (`InStock`, `itemCondition`, `gtin13`, `sku`), `OfferShippingDetails`, `MerchantReturnPolicy`, `BreadcrumbList` en `OnlineStore` in de eerste HTML; `fetchPriority="high"` op de eerste productfoto; geen scripts van derden; geen `aggregateRating` of `review` (D-12 gehaald); robots.txt sluit alleen `/beheer` en `/api/` uit; `og:image` per pagina (audit).

---

## 3. Bevindingen en verbeterpunten

Ernst: **blokkerend** (kan indexering of citatie stoppen), **belangrijk**, **kans**. Soort: **Code**, **Content**, **Eigenaar** (buiten de code). Impact en inspanning zijn mijn inschatting (`AANNAME`), niet gemeten.

### 3.1 Techniek, crawl en index

#### T-1 · Toegang van Googlebot, Bing en AI-bots bevestigen — **blokkerend**, Eigenaar
- **Bewijs:** nagemaakte Googlebot 403, GPTBot 429, ClaudeBot, PerplexityBot, OAI-SearchBot 200 (`GEMETEN 2026-12-14`; zelfde als 2026-12-08). Server-header `server: hcdn`, `platform: hostinger`.
- **Waarom:** bevestigt of er überhaupt wordt geïndexeerd. Geen enkel ander punt heeft zin zonder dit.
- **Impact:** zeer hoog (alles of niets). **Inspanning:** 30 minuten. **Prioriteit:** P0.
- **Stappen:** Search Console: domeineigendom verifiëren (DNS), "Live URL testen" op `/`, `/wonen` en een productpagina; sitemap `https://wonzo.nl/sitemap.xml` indienen; Pagina's-rapport bekijken. Bing Webmaster Tools: Search Console-import gebruiken, sitemap indienen. Staat er een 403 of "geblokkeerd door CDN": botbescherming in hPanel aanpassen.
- **GPTBot 429:** botbescherming van de CDN. Dat botst met de keuze van 2026-12-12 "AI-crawlers blijven toegestaan". Zie vraag V-3.

#### T-2 · WZ-2 uitrollen — **belangrijk**, Eigenaar/GATE 4
Zie 2.1. Daarna de controle uit `WZ-2_report-out.md` § 7 herhalen en de volgende punten meten, want WZ-2 meldde ze als niet gemeten:
1. `/wonen` aantal kaarten en HTML-grootte met de echte catalogus (nu 1,33 MB).
2. `?pagina=N` voorbij de laatste pagina geeft nu 200 met `noindex,follow` (AANNAME in D-40). Meten of Search Console dit als "soft 404" markeert.
3. De 404 heeft na hydratatie twee `<title>` en twee `<meta name="description">` (WZ-2 § 5): opruimen is klein werk (T-7).

#### T-3 · Productmetadata: titel en omschrijving die iets zeggen — **belangrijk**, Code
- **Bewijs** (`GEMETEN 2026-12-14`, vijf producten uit de sitemap):
  - Titels met leveranciersspecificaties: "Canvas DKD Home Decor polyestyreen Canvas 53 x 3,5 x 73 cm | WonZo" (de woorden "polyestyreen" en "Canvas" komen uit de BigBuy-naam); "Kruk DKD Home Decor Wit Metaal Polypropyleen 50 x 51 x 104 cm | WonZo".
  - Dezelfde BigBuy-openingszin op twee verschillende producten: "Als je een vleugje originaliteit wilt toevoegen aan je huis, dan kan dat met …" (Canvas én Kruk). Dat is boilerplate van de leverancier, geen beschrijving.
  - Descriptions worden midden in een zin afgekapt met "…": "…een kruidenrek met twintig houders dat je met een plakstrip aan de binnenkant van een kastdeur of op tegels zet…".
- **Voorstel (technische spec):**
  1. Titel: `{naam} | WonZo` blijft; bij een naam > 55 tekens eerst maat- en materiaaltokens van het einde afhalen (`" 53 x 3,5 x 73 cm"` en kleurwoorden), pas daarna afkappen op een heel woord. Dit raakt alleen de `<title>`; `h1` en adres blijven de volledige naam of de eigen naam (D-07).
  2. Description: prijs en levertijd vooraan (zoals nu), daarna de eigen inleiding (D-07); bij ontbreken de eerste zin van de leverancierstekst. Afkappen op een zinseinde of heel woord vóór 155 tekens, zonder "…" midden in een zin. Zonder eigen inleiding géén doorzichtige boilerplate: herken de zinnen die op meer dan N producten letterlijk voorkomen (zie T-4).
  3. Test: geen description > 160 tekens; geen titel > 60 tekens bij een eigen naam; unit-test op het afkappen.
- **Impact:** gemiddeld (CTR, kans dat Google zelf een titel kiest). **Inspanning:** klein (< 1 dag). **Prioriteit:** P1.

#### T-4 · Duplicate leveranciersboilerplate herkennen — **belangrijk**, Code (analyse eerst)
- **Bewijs:** zie T-3, tweede punt. Hoeveel producten dezelfde openingszin delen is niet gemeten.
- **Voorstel:** een eenmalig script (geen runtime-code) dat de eerste zin van elke omschrijving telt en de zinnen met ≥ 5 treffers uitvoert. Resultaat: een lijst van producten die voorrang krijgen in `/beheer/productteksten`, en een regel in de metadata-functie die zulke zinnen overslaat. Het script leest alleen de catalogustabel.
- **Impact:** gemiddeld. **Inspanning:** klein. **Prioriteit:** P1.

#### T-5 · Engelse productpagina's: kwaliteit meten — **kans**, Code (meting) en Content
- **Bewijs:** de sitemap bevat `/en/product`-adressen naast elk NL-adres (`GEMETEN 2026-12-14`: 588 `<loc>` in totaal; het aantal producten per taal is niet apart geteld). Voorbeeld EN: "Clothes Folder InnovaGoods", description een vertaling van de leveranciersomschrijving. De audit van 2026-12-08 vond al Zweedse woorden in Nederlandse namen ("Trädgårdsstol"; D-31).
- **Risico (`AANNAME`):** EN-pagina's met kapotte of onvertaalde namen zijn dunne pagina's in een taal waar de winkel niet in verkoopt (alleen NL levering, D-14). Dat kan de beoordeling van de hele site drukken.
- **Voorstel:** meet hoeveel EN-productnamen gelijk zijn aan de NL-naam of een niet-Engelse taal bevatten. Is dat veel: EN-productpagina's `noindex,follow` met een canonical naar zichzelf en weg uit de sitemap, met de EN-startpagina en -gidsen wel indexeerbaar. Dat is een keuze van de eigenaar (V-5), want het raakt D-32.
- **Impact:** onbekend. **Prioriteit:** P2, na de meting.

#### T-6 · Core Web Vitals meten — **belangrijk**, Eigenaar (meting)
- **Bewijs:** nooit gemeten (audit § Performance). Alleen TTFB en CLS.
- **Voorstel:** (a) PageSpeed Insights met een eigen API-sleutel op `/`, `/wonen`, een productpagina, de gids; (b) Search Console › Core Web Vitals zodra er verkeer is (CrUX heeft drempels, `AANNAME` dat de site er nog niet over zit); (c) geen extra scripts bijbouwen om dit te meten (D-10).
- **Verwachte zwakke plek:** `/wonen` van 1,3 MB HTML met 228 foto's; paginering lost dat op zodra het live is.
- **Prioriteit:** P1 meten, daarna beslissen.

#### T-7 · 404-pagina dubbele `<title>` en `<meta>` — **kans**, Code
- **Bewijs:** `WZ-2_report-out.md` § 5. Server-HTML is goed, na hydratatie twee titels.
- **Spec:** verwijder `<title>`/`<meta>` uit het 404-component en laat alleen `generateMetadata` over. **Inspanning:** klein. **P3.**

#### T-8 · `lastmod` bewaken — **kans**, Code (klein)
- **Bewijs:** 2.2 punt 6.
- **Spec:** een unit-test of controlescript dat waarschuwt als meer dan 90 % van de producten dezelfde `lastmod` krijgt zonder dat de prijsregel is gewijzigd. Of: een bulkprijswijziging met minder dan 1 cent verschil schrijft geen `price_history`-rij (`AANNAME`: nakijken in `src/lib/discounts/store.ts`). **P3.**

### 3.2 Gestructureerde gegevens

#### S-1 · Product/Offer is op orde; kleine aanvullingen — **kans**, Code
- **Bewijs:** productpagina bevat `Product`, `Offer`, `Brand`, `OfferShippingDetails`, `ShippingDeliveryTime`, `MerchantReturnPolicy`, `BreadcrumbList`, `gtin13`, `sku` (`GEMETEN 2026-12-14`).
- **Aanvullingen:**
  1. `handlingTime` (open sinds 27-11): vraagt een splitsing van de levertijd in verwerking en transport in `src/lib/catalog/delivery.ts` (`AANNAME` in D-13: transport 3–5 werkdagen). Pas doen als de eigenaar een eigen waarde heeft; geen verzonnen getal.
  2. `priceValidUntil` is niet nodig en niet aanwezig; laat weg.
  3. `Product.description` gelijk aan de zichtbare tekst (regel in `frontend.md`): niet veranderd.
- **Impact:** laag. **P3.**

#### S-2 · `Article` voor de koopgids — **kans**, Code
- **Bewijs:** de gids heeft `BreadcrumbList` en `ItemList` (D-38), geen `Article`.
- **Spec:** `Article` met `headline`, `datePublished`, `dateModified`, `author` (de organisatie, `@id` van `OnlineStore`) en `inLanguage`. De datums moeten dezelfde zijn als de zichtbare "Bijgewerkt op" op de pagina; die bestaat voor de gids (D-39 noemt een eigen datum). Voeg de zichtbare datum toe als die ontbreekt.
- **Verwachte impact:** laag voor rich results, gemiddeld voor citeerbaarheid (datum als versheidssignaal, `AANNAME`). **Inspanning:** klein. **P2.**

#### S-3 · Wat niet te bouwen
- **`FAQPage`:** besloten (D-40, 2026-12-12); Google toont geen FAQ-resultaten meer voor een winkel. Niet bouwen.
- **`AggregateRating` en `Review`:** D-12, tot er echte beoordelingen zijn én de eigenaar het kiest.
- **`SearchAction`/sitelinks-zoekvak:** `/zoeken` is `noindex`; levert niets (WZ-2 S-14).
- **`llms.txt` voor Google:** `GEDOCUMENTEERD 2026-12-14` (Google Search Central, "AI features"): Google gebruikt geen `llms.txt` en vraagt geen speciale markup voor AI Overviews of AI Mode. Het bestand blijft bestaan (kost niets) maar is geen SEO-maatregel.

### 3.3 AEO: antwoorden die als snippet of AI-antwoord kunnen dienen

`GEDOCUMENTEERD 2026-12-14`: voor AI Overviews en AI Mode geldt geen aparte optimalisatie; een pagina moet geïndexeerd zijn en met een snippet getoond mogen worden. AEO is dus gewoon helder, direct antwoord op de echte vraag, op een geïndexeerde pagina.

#### A-1 · Vraagpagina's: eerst uitrollen, dan meten — **belangrijk**, Code (klaar) en Eigenaar
WZ-2 bouwt "Wat is WonZo?" en vraagkoppen (S-08, S-09). Ze zijn niet live (2.1). Na uitrol: Search Console › Prestaties op de pagina `/zo-werkt-wonzo` en `/retour`, filter op zoektermen met "wonzo".

#### A-2 · Antwoordblok bovenaan elke categorie — **kans**, Content en Code
- **Bewijs:** de categorie-omschrijvingen (125–149 tekens) staan in de metadata; op de pagina staat keuzeadvies (113–172 woorden, audit).
- **Voorstel:** onder de h1 één alinea van 40–60 woorden met een directe definitie en feiten uit de catalogus, bijvoorbeeld "WonZo heeft [N] artikelen voor opslag en organisatie, vanaf € [min] tot € [max]; bestellingen vanaf € 50 worden gratis bezorgd." `[N]`, `[min]`, `[max]` komen live uit de catalogus (nooit uit de tekst: patroon van D-38). Zo ontstaat een zelfstandige, citeerbare passage met cijfers en een datum.
- **Eis:** geen superlatieven, geen "beste", geen nep-urgentie (D-35), geen vergelijking met andere winkels (D-38).
- **Impact:** gemiddeld voor AI-citatie, `AANNAME`. **Inspanning:** klein tot gemiddeld. **P2.**

#### A-3 · Meer koopgidsen — **belangrijk**, Content (zie § 5 contentbrief)
De enige pagina met eigen advies is de gids "Opbergen en organiseren" (1.347 woorden NL, audit). Informatieve vragen zijn waar AEO en GEO op rusten. **P1 voor Content.** Zie § 5.

#### A-4 · Zichtbare "Bijgewerkt op" en auteurschap — **kans**, Code en Eigenaar
- De bijwerkdatum op `/zo-werkt-wonzo` komt uit één constante (`FACTS_UPDATED`); wie hem bijhoudt is open (WZ-2 O-8, V-6).
- Voor de gids: de naam van een persoon of "Het WonZo-team" als auteur, naar keuze van de eigenaar (V-7). Een eenmanszaak heeft geen verplichte persoonsnaam; E-E-A-T is gebaat bij een herkenbaar iemand (`AANNAME`).

### 3.4 Content en E-E-A-T

#### C-1 · Eigen productnamen en -inleidingen: de grootste inhoudswinst — **belangrijk**, Eigenaar/Content
- **Bewijs:** `GEMETEN 2026-12-14`: van vijf geteste producten uit de sitemap (nummer 3, 40, 90, 150, 220) heeft er één een duidelijk eigen inleiding (kruidenrek Jarlock). De andere vier tonen BigBuy-tekst: "Als je een vleugje originaliteit …" (2×), "Als u graag voor elk detail van uw huis zorgt …" (met "u"), "Neem je favoriete koude of warme dranken overal mee naartoe …" (een vertaalde reclamezin). Steekproef van 5, niet representatief.
- **Wat er is:** `/beheer/productteksten` (D-07), 18 conceptinleidingen (`wonzo.nl-audit/PRODUCTINLEIDINGEN-concept.md`), 600 tekens per taal.
- **Beperking:** 540 producten met de hand schrijven is veel. Zonder zoekdata (Search Console heeft er nog geen) weet niemand welke 50 het eerst moeten (`AANNAME`).
- **Voorstel (volgorde):**
  1. De 18 concepten nalezen en invoeren.
  2. Zodra Search Console 2–4 weken data heeft: de top 50 producten op vertoningen krijgen een eigen naam en inleiding.
  3. Daarvoor: de producten met de duplicate openingszin (T-4) en met de langste, rommeligste namen.
  4. Geen automatische tekstgeneratie op schaal voor de overige producten. Dat is precies "AI-spam op schaal". Wel een tussenstap die alleen feiten toont: een blok "Kenmerken" met afmetingen, materiaal, aantal en gewicht uit de catalogusdata; die staat al deels in de markering (`PropertyValue`). Zichtbaar maken is een keuze van de eigenaar en een ontwerpkwestie (frontend-agent), geen code in dit document.
- **Impact:** hoog op de lange termijn (`AANNAME`). **Inspanning:** groot (uren per tien producten). **P1.**

#### C-2 · Voorraadpagina's: zichtbaar onderscheid maken — **kans**, Content
- Tijdelijk uitverkochte pagina's (D-02) zijn geen index-ballast zolang ze maximaal 30 dagen leven. Geen actie, wel meten: Search Console › Pagina's, "Soft 404" of "Gecrawld, niet geïndexeerd".

#### C-3 · Categorie- en subcategorieteksten — **belangrijk**, Content
- **Bewijs:** hoofdcategorieën hebben keuzeadvies (audit); subcategorieën (12 NL) hebben alleen een omschrijving van WZ-2, geen zichtbare lopende tekst (`AANNAME`, niet opnieuw gemeten; controleer na uitrol).
- **Voorstel:** per subcategorie 80–120 woorden: voor wie, waar je op let (3 punten), link naar een gids als die er is. Prioriteit naar aantal producten: Opslag en organisatie, Meubilair, Huisdecoratie, Tuinmeubelen (volgorde `AANNAME`, aantallen per subcategorie nog niet gemeten).

#### C-4 · E-E-A-T-signalen die WonZo wel kan geven — **kans**, Content en Eigenaar
- Aanwezig: KvK, btw, adres, voorwaarden, retour, duidelijke bedragen (audit, Betrouwbaarheid 24/30).
- Ontbreekt: ervaring (eigen foto's, eigen test, "wat we zelf bekeken hebben"), antwoordtijd op contact (open sinds 27-11), beoordelingen (nog geen; D-12).
- **Voorstel:** een foto van één verpakt pakket of eigen foto's bij een gids is eerlijker dan nieuwe sterren; alleen doen als de eigenaar echt een product in handen heeft gehad. Anders niet bijbouwen (geen nepervaring).

### 3.5 Interne links

#### I-1 · Gerelateerde artikelen op de productpagina — **kans**, Code
- **Bewijs:** een zoekactie in `src/` en `messages/` vindt geen "gerelateerd", "vergelijkbaar" of "related" blok bij een product; alleen de gids linkt naar producten (`GEMETEN 2026-12-14`, grep).
- **Waarom:** een productpagina heeft nu naar boven een broodkruimel en naar de gids, maar niet zijwaarts. Voor de crawler is elk product bereikbaar via paginering of sitemap (na T-2), maar zijwaartse links helpen discovery en geven de gebruiker een volgende stap.
- **Spec:** onder het koopblok een lijst "Meer in {subcategorie}" van 4 artikelen uit dezelfde subcategorie (op voorraad, niet het artikel zelf), server-side, stabiel gesorteerd (bijvoorbeeld op prijs-nabijheid, `AANNAME`) zodat de HTML niet bij elke ronde verspringt. Kopniveau h2, kaarten h3. Geen nep-urgentie, geen "populair". Voorraadcontrole en prijs uit de catalogus.
- **Impact:** gemiddeld voor crawldiepte en conversie (`AANNAME`). **Inspanning:** klein tot gemiddeld. **P2.**

#### I-2 · Gidsen vanuit meer plekken — **kans**, Code
Zodra er meer gidsen zijn (§ 5): dezelfde patronen als D-38 (voettekst, startpagina, categorie, producten uit die subcategorie, `llms.txt`).

### 3.6 GEO: citeerbaarheid en entiteit

#### G-1 · Toegang van AI-bots: een bewuste keuze, nu tegenstrijdig — **belangrijk**, Eigenaar
- **Bewijs:** `robots.txt` staat alles toe (`src/app/robots.ts`, regel `userAgent: "*"`). Maar de CDN geeft GPTBot 429 (`GEMETEN 2026-12-14`); andere bots 200.
- **Actuele namen** (`GEDOCUMENTEERD 2026-12-14`, developers.openai.com): `OAI-SearchBot` voor ChatGPT Search, `GPTBot` voor het trainen van modellen, `ChatGPT-User` voor een bezoek namens een gebruiker (negeert robots.txt mogelijk). Elke instelling is onafhankelijk. Voor Google geldt `Google-Extended` als opt-out voor Gemini/training; dat is mijn kennis uit eerdere jaren en niet opnieuw geverifieerd (`AANNAME`). Perplexity: `PerplexityBot` (search) en `Perplexity-User`; Anthropic: `ClaudeBot`, `Claude-SearchBot`, `Claude-User` (namen niet opnieuw geverifieerd, `AANNAME`).
- **Afweging, niet mijn keuze:** zichtbaarheid in AI-antwoorden vraagt toegang voor de zoekbots; toestaan van trainingsbots geeft hergebruik van de teksten zonder garantie op een vermelding. Zie V-3.
- **Als de eigenaar het wil, spec:** `robots.ts` krijgt per bot een regel; `OAI-SearchBot` en `PerplexityBot` toestaan, `GPTBot` en `Google-Extended` toestaan of weigeren naar keuze. Een test dat de regels leesbaar blijven. Impact op Google-ranking: geen (`Google-Extended` staat los van Search, GEDOCUMENTEERD in eerdere audits, hier niet opnieuw geverifieerd).

#### G-2 · Entiteit en `sameAs` — **kans**, Eigenaar
- **Bewijs:** `Organization` heeft naam, adres, KvK, btw, contactpunt (WZ-2); geen `sameAs` (besluit 2026-12-12: de eigenaar heeft geen profielen).
- **Voorstel:** `sameAs` pas toevoegen als echte profielen bestaan, bijvoorbeeld een Google Bedrijfsprofiel (`AANNAME`: werkt alleen bij zichtbaar adres of dienstgebied; de winkel gebruikt het woonadres, dus nakijken), een KvK-profiel, LinkedIn. Eén vermelding die overal dezelfde naam, hetzelfde adres en dezelfde rechtsvorm noemt, is het doel.
- **Impact:** laag tot gemiddeld voor AI-herkenning, `AANNAME`. **Eigenaar.**

#### G-3 · Citeerbare passages met eigen cijfers — **kans**, Content
WonZo heeft echte, eigen feiten die andere winkels niet hebben: aantal artikelen per subcategorie, prijsranges, vaste verzend- en retourregels, werkelijke levertijden, wat niet verkocht wordt (D-36). Een pagina "Zo werkt WonZo" met datum, en gidsen met live cijfers, zijn de beste kandidaten. Cijfers altijd live uit de catalogus; elke bewering controleerbaar (D-38). Geen vergelijking met andere winkels.

#### G-4 · `llms.txt` — **kans**, Code (klein, na uitrol)
Blijft zoals WZ-2 het bouwde; geen rankingfactor (`GEDOCUMENTEERD 2026-12-14` voor Google). Bij nieuwe gidsen aanvullen.

### 3.7 Off-site

Dit zijn geen codewijzigingen.

#### O-1 · Google Merchant Center en vermeldingen in Shopping — **belangrijk**, Eigenaar
- **Bewijs:** `GEDOCUMENTEERD 2026-12-14` (support.google.com/merchants): nieuwe accounts zijn standaard aangemeld voor gratis vermeldingen; producten die Google crawlt kunnen verschijnen, ook zonder markup; verzending moet voor Nederland worden ingesteld; het retourbeleid hoort op de site en bij voorkeur ook in Merchant Center. Een garantie op vertoning bestaat niet.
- **Wat WonZo al heeft:** `gtin13`, `Offer`, verzending en retour in de markering.
- **Stappen:** account maken, website claimen en verifiëren, verzendinstellingen (€ 5,95; gratis vanaf € 50; grote artikelen per stuk), retourbeleid (14 dagen), daarna bekijken wat Google uit de markering oppikt.
- **Eigen feed:** optioneel en code (een XML- of Merchant API-feed uit de catalogus). Pas overwegen als de markering te veel afwijzingen geeft. Dat vraagt een nieuwe route en mogelijk een dependency: keuze voor de eigenaar (V-4).
- **Beperking:** uitverkochte producten horen niet in een feed (D-02).

#### O-2 · Bing Webmaster Tools en IndexNow — **belangrijk**, Eigenaar
Sitemap indienen, `INDEXNOW_KEY` instellen (D-39), `https://wonzo.nl/indexnow.txt` controleren. Bing voedt ook een deel van de AI-antwoorden van andere assistenten (`AANNAME`).

#### O-3 · Vermeldingen en links — **kans**, Eigenaar
Alleen echte en verdiende: bijvoorbeeld het KvK-bedrijfsprofiel, een lokale Arnhemse ondernemersgids, of een leverancier/merk die een winkellijst heeft. Geen gekochte links, geen nepreviews. Een keurmerk als Thuiswinkel Waarborg is bewust uitgesteld (D-35 "keurmerk later"); als het ooit komt, geeft het het sterkste vertrouwenssignaal (`AANNAME`).

#### O-4 · Pinterest en beeldzoeken — **kans**, Eigenaar
Wonen en decoratie zijn visuele categorieën. Een Pinterest-bedrijfsprofiel met productpins is een vermelding buiten de site (`AANNAME` over het effect). Pas doen na O-1, want de feed is hetzelfde.

---

## 4. Wat de live catalogus voor indexering betekent

- **De catalogus is echt, niet mock.** `GEMETEN 2026-12-14`: 588 adressen in de sitemap, productpagina's met BigBuy-foto's op `cdnbigbuy.com` (via het eigen domein), GTIN en echte prijzen. Dat staat haaks op de "voorbeeldproducten" in D-00 (2026-10-06), maar volgt uit D-31 en D-03 (beide inmiddels beslist). Of de getoonde prijzen de prijsregel van D-03 volgen, heb ik niet gecontroleerd; zie het bericht D-03 "sleutel pas live na de prijsregel" (`AANNAME`: niet nagegaan of dat nu zo is).
- **Gevolgen voor Google:**
  1. Elke prijs of naam die nu live staat, wordt gecrawld en kan in de index komen. Prijsfouten en rommelige namen blijven dus zichtbaar. Een gewijzigd adres krijgt een 308 (D-39), dus aanpassen kost geen index.
  2. Een mock-catalogus (bij een uitval van de database valt de winkel terug op de mock als het token ontbreekt; CLAUDE.md "de site moet altijd zonder token blijven werken") zou in de sitemap 92 in plaats van 588 adressen tonen en producten laten verdwijnen. `AANNAME`: de sitemap valt ook terug op de mock als de bron wisselt. **Controle voor de Engineer:** wat de sitemap en de productpagina's doen als de bron even uitvalt; een tijdelijke 404 op honderden producten is slechter dan een 503 met `Retry-After`. Open vraag V-8.
  3. 1 % van de leverancierscatalogus is op voorraad (D-01), dus de verkoopbare set verandert; uitverkocht tonen (D-02) dempt het wegvallen van pagina's.

---

## 5. Contentbrief: koopgidsen (D-38 uitbreiden)

D-38 staat open met de vraag "komen er meer gidsen en voor welke subcategorieën". Aanbeveling: ja, drie tot vijf, alleen waar de winkel minimaal 8 artikelen in die subcategorie op voorraad heeft (aantallen per subcategorie zijn niet gemeten; eerst tellen). Per gids: geen vergelijking met andere winkels (BW 6:194a, D-38), geen sterren (D-12), geen "beste"-claims zonder criterium, prijs en voorraad uit de catalogus.

Kandidaten uit de toegestane subcategorieën van D-02 (volgorde en zoekintentie zijn `AANNAME`; geen zoekvolumes gemeten):

| Gids (NL) | Vraag in de h1 of eerste h2 | Subcategorie | Seizoen |
|---|---|---|---|
| Hoe kies je tuinmeubelen en parasols voor een kleine tuin of balkon? | "Welke tuinmeubelen passen op een klein balkon?" | Tuinmeubelen, parasols | voorjaar–zomer |
| Houtskoolbarbecue kiezen: wat heb je nodig? | "Welke houtskoolbarbecue past bij jouw tuin?" | Houtskoolbarbecues en accessoires | voorjaar–zomer |
| Kamperen: slaapuitrusting en kampeermeubels kiezen | "Wat heb je nodig voor een eerste kampeertrip?" | Kampeermeubelen en slaapuitrusting | voorjaar–zomer |
| Thuis sporten zonder apparaten: wat past in een kleine ruimte? | "Hoeveel ruimte heb je nodig om thuis te sporten?" | Thuis sporten | het hele jaar, piek januari |
| Halsbanden en tuigen: de juiste maat voor je hond | "Hoe meet je de maat van een halsband?" | Dierproducten | het hele jaar |

**Structuur per gids** (naar het patroon van `src/lib/guides/index.ts` en `messages/` onder `guides`):
1. h1 als vraag of "wat kies je"; direct onder de h1 het kernantwoord in 40–60 woorden.
2. "Bijgewerkt op" met datum; auteur zoals de eigenaar kiest (V-7).
3. Een korte keuzehulp als lijst of tabel (criteria: ruimte, materiaal, gebruik, onderhoud), zonder te beweren dat WonZo's artikel beter is dan dat van een ander.
4. Per sectie een `ItemList` met 2–6 artikelen: naam, afmetingen, prijs, levertijd, live uit de catalogus; houdt een sectie minder dan 2 artikelen over: link naar de subcategorie (patroon D-38).
5. "Waar let je op" als genummerde lijst van 5 punten; een korte sectie "Zo meet je" met cijfers en eenheden.
6. Interne links: naar de subcategorie, naar `/zo-werkt-wonzo` (bezorging en retour), en vanaf de gids naar twee verwante gidsen.
7. Wettelijke grens: bij elektrische of batterijgebonden artikelen niet adviseren (D-02, D-36 sluiten die uit).

**Kernantwoorden die als snippet kunnen dienen** (concept; cijfers invullen uit de catalogus, dus geen vaste waarden in de tekst):
- "Welke tuinmeubelen passen op een klein balkon?" Antwoord: opklapbare stoelen en een klein tafeltje; meet eerst de vrije vloer in centimeters en reken 60 cm looproute.
- "Hoe meet je een halsband?" Antwoord: meet de nek met een zachte meetlint, voeg 2 cm toe voor kleine honden en 3 cm voor grote, en kies de dichtstbijzijnde maat. (`AANNAME`: de getallen zijn standaard dierenwinkelpraktijk; een deskundige moet ze nalopen voordat ze online gaan, want bij een verkeerd getal ontstaat een product-veiligheidsvraag.)

---

## 6. Specificatie voor de Engineer (alleen als de eigenaar akkoord is)

Geen code in deze story. Wat de Engineer krijgt, in volgorde van waarde:

1. **T-3 metadata afkappen** (`src/lib/seo.ts` en de functie die de productomschrijving opbouwt): zinseinde of heel woord vóór 155 tekens; geen "…" midden in een zin; titel zonder maattokens als hij > 60 tekens is. Tests: lengtes; een naam met maat; een omschrijving zonder punt.
2. **T-4 analysescript** (`scripts/`, alleen lezen): telt de eerste zin per omschrijving, schrijft een csv.
3. **S-2 `Article`** voor de gids met `datePublished`, `dateModified` (zichtbare datum, dezelfde waarde als de markering), `author` en `inLanguage`.
4. **I-1 "Meer in {subcategorie}"**: server-side, 4 artikelen, stabiele volgorde, alleen op voorraad, `h2` met h3-kaarten, geen eigen pagina's of parameters.
5. **T-7 404**: dubbele `<title>` en `<meta>` weg.
6. **G-1** (alleen na keuze V-3): `robots.ts` met een regel per bot.
7. **T-8** een controle op `lastmod`.

Alles binnen de bestaande architectuur: geen nieuwe dependency, geen tracking, geen cookies (D-10).

---

## 7. Meetplan

Er is geen officiële tool voor GEO. Alles hieronder is een eigen, herhaalbare meting met een datum.

| KPI | Nulmeting | Tool | Frequentie |
|---|---|---|---|
| Geïndexeerde adressen van 588 in de sitemap | **niet gemeten** (eerste actie T-1) | Search Console › Pagina's | wekelijks |
| Gecrawld, niet geïndexeerd; soft 404 | niet gemeten | Search Console › Pagina's | wekelijks |
| Vertoningen, klikken, CTR, gemiddelde positie per paginatype | niet gemeten | Search Console › Prestaties | wekelijks |
| Geïndexeerde adressen bij Bing, IndexNow-meldingen | niet gemeten | Bing Webmaster Tools | wekelijks |
| LCP, INP, CLS (veld) | alleen CLS 0 en TTFB 0,12 s (audit, lab) | PageSpeed met eigen sleutel; Search Console › Core Web Vitals | maandelijks |
| Rich-resultresultaten Product en Breadcrumb | niet gemeten | Rich Results Test; Search Console › Verbeteringen | na uitrol, daarna maandelijks |
| Gratis vermeldingen in Google | niet gemeten | Merchant Center › Diagnostiek | maandelijks na O-1 |
| Eigen paginabezoeken per pagina | bestaat (D-10, eigen telling) | `/beheer` statistieken | wekelijks |
| AI-vermeldingen | niet gemeten | vaste lijst van 10 vragen in ChatGPT, Perplexity, Gemini en Google AI Mode; per vraag noteren: genoemd ja/nee, bron, datum | maandelijks, met dezelfde vragen |

**Vragenlijst voor de AI-meting (voorstel, nog niet gedraaid):** "Wat is WonZo?", "Is WonZo een betrouwbare webwinkel?", "Wat kost verzending bij WonZo?", "Hoe retourneer ik bij WonZo?", "Waar koop ik een opbergbox voor mijn kast?", "Hoe kies ik een organizer voor mijn keuken?", "Welke tuinmeubelen passen op een klein balkon?", "Hoe meet ik een halsband?", plus twee vragen over de eigen gidsen. De antwoorden schommelen per dag; één meting zegt weinig, een reeks wel (`AANNAME`).

Het verwachte effect van elk punt is een hypothese; geen belofte over posities of vermeldingen.

---

## 8. Geprioriteerde roadmap

| Fase | Wat | Wie | Afhankelijk van |
|---|---|---|---|
| **Nu (deze week)** | T-1 Search Console en Bing, sitemap indienen, bots bevestigen | Eigenaar | niets |
| | T-2 WZ-2 uitrollen (GATE 4) en controle `WZ-2_report-out.md` § 7 | Gebruiker | commit en push na GO |
| | O-2 `INDEXNOW_KEY` instellen | Eigenaar | |
| | O-1 Merchant Center aanmaken en verifiëren | Eigenaar | |
| | T-6 eerste PageSpeed-meting | Eigenaar of Claude met sleutel | |
| **Binnen 2 weken** | C-1 de 18 conceptinleidingen invoeren | Eigenaar | |
| | T-3 en T-4 metadata en boilerplate-analyse | Engineer | akkoord |
| | G-1 keuze AI-bots, CDN-instelling gelijk trekken | Eigenaar | V-3 |
| **Binnen een maand** | A-3 eerste nieuwe gids (kies uit § 5) | Content, daarna Engineer | V-1 |
| | I-1 "Meer in …"-blok | Engineer | |
| | S-2 `Article` | Engineer | |
| | C-1 top 50 op vertoningen een eigen naam en inleiding | Eigenaar | 2–4 weken Search Console-data |
| | T-5 meting van de EN-productpagina's | Engineer (meting) | |
| **Daarna** | A-2 antwoordblok per categorie, C-3 subcategorieteksten | Content en Engineer | |
| | G-2, O-3, O-4 vermeldingen | Eigenaar | |
| | handlingTime (S-1) | Engineer | waarde van de eigenaar |

**Wat ik niet aanraad:** `FAQPage`, `AggregateRating`, een vergelijkingspagina met andere winkels, tekstgeneratie van 540 omschrijvingen, een telscript van een derde, gekochte links.

---

## 9. Beslissingen voor de gebruiker en de eigenaar

| # | Vraag | Mijn aanbeveling |
|---|---|---|
| V-1 | Komen er meer koopgidsen (D-38), en welke eerst? | ja; eerst tuinmeubelen/parasols en thuis sporten, mits de subcategorie ≥ 8 artikelen op voorraad heeft |
| V-2 | Wie schrijft en nakijkt de teksten, en tot wanneer? Eigenaar kan niet 540 producten doen | top 50 op basis van Search Console, de rest met feiten |
| V-3 | AI-crawlers: wil de eigenaar zichtbaarheid in AI-antwoorden (OAI-SearchBot, PerplexityBot, Claude-SearchBot) maar trainingsbots (GPTBot, `Google-Extended`) weren, of alles toestaan, of alles weren? De CDN weert GPTBot nu feitelijk met 429 | geen eigen advies: afweging tussen zichtbaarheid en hergebruik is aan de eigenaar |
| V-4 | Eigen productfeed voor Merchant Center (nieuwe route, mogelijk nieuwe dependency)? | eerst Merchant Center met de markering, feed alleen als dat te weinig oplevert |
| V-5 | EN-productpagina's `noindex` als de EN-kwaliteit tegenvalt (raakt D-32)? | eerst meten (T-5) |
| V-6 | Wie houdt de datum "Bijgewerkt op" bij? | de eigenaar, bij elke wijziging van een bedrijfsfeit |
| V-7 | Naam van de auteur bij gidsen: persoon of "het WonZo-team"? | de eigenaar kiest |
| V-8 | Wat moet de sitemap en de productpagina's doen als de database of de bron kort uitvalt (nu: terugval op mock of 404)? | 503 met `Retry-After` in plaats van een lege of mock-sitemap; Engineer onderzoekt de huidige terugval eerst |
| V-9 | Antwoordtijd op de contactpagina (open sinds 27-11) | alleen een echte waarde |
| V-10 | D-40 op `DECIDED` zetten, D-38 beantwoorden | lead of gebruiker |

---

## 10. Niet geverifieerd en aannames

- Geen toegang tot Search Console, Bing Webmaster Tools, Merchant Center, PageSpeed, de database of de rapporten: alle posities, indexatiecijfers, zoekvolumes en effecten in dit document zijn niet gemeten.
- De bot-tests gebruiken een nagemaakte useragent; de echte bots kunnen anders behandeld worden.
- Van de 588 sitemapadressen zijn er ongeveer 20 opgehaald (`GEMETEN 2026-12-14`); de steekproef van vijf producten is te klein om percentages te noemen.
- De user-agentnamen van Perplexity, Anthropic en Google-Extended zijn niet opnieuw geverifieerd; alleen OpenAI is dat op 2026-12-14.
- De waarden in § 5 (halsbandmaat, looproute) zijn voorbeelden voor de briefing, geen feiten; een deskundige controleert ze vóór publicatie.
- Of de prijzen op de live site de prijsregel van D-03 volgen, is niet nagegaan.
- De rol van de CDN (403 en 429) kan per dag verschillen.
- Geen enkele verwachting in dit document is een belofte over rankings of AI-vermeldingen.
