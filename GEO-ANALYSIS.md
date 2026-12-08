# GEO-analyse wonzo.nl

**Datum:** 2026-11-21
**Methode:** de live site opgehaald met curl en bekeken in een browser (een paar verzoeken met pauzes, omdat de beveiliging van Hostinger op veel verzoeken reageert), plus de broncode (`main`, commit `65f2596`).
**Niet gemeten:** citaties in ChatGPT, Perplexity of Google AI Overviews, en vermeldingen van het merk. Daarvoor was geen meetdienst beschikbaar (bijv. DataForSEO).

> Uitgangspunt, volgens Google zelf: optimaliseren voor AI-zoeken *is* SEO. Alles hieronder is gewone SEO, toegepast op AI-zoekoppervlakken.

---

## 0. Eerst dit: de live winkel is op dit moment leeg

| Pagina | Wat er nu staat |
|---|---|
| `/` | "Altijd leverbaar" zonder één product eronder; de productlijst naast de zoekbalk ontbreekt |
| `/wonen` | "0 producten" |

Vermoedelijke oorzaak: `CATALOG_SOURCE=database` staat al aan, terwijl de eerste ronde van de catalogus nog loopt (om 11:30 gestart; de merken wachten op de limiet van BigBuy). De live database heeft nog geen verkoopbare artikelen.

**Gevolg voor GEO en SEO:** zoekmachines en AI-crawlers zien nu lege categoriepagina's, en Google kan die als dunne inhoud opslaan. **Advies:** zet `CATALOG_SOURCE` terug op `mock` tot de ronde klaar is (`catalog_sync_runs.status = ok`), of laat het zo als de ronde binnen enkele uren klaar is. Kort leeg is geen ramp; weken leeg wel.

Ook gezien: op de startpagina staat bij een lege catalogus de kop "Altijd leverbaar" zonder iets eronder. Een categorie heeft wél een lege toestand. Kleine fout in de code, apart op te pakken.

---

## 1. GEO-gereedheid: 43/100

Dit is een eigen checklistscore. Hij voorspelt niet hoe vaak de site geciteerd wordt.

| Onderdeel | Gewicht | Score | Waarom |
|---|---|---|---|
| Citeerbaarheid | 25 | 8 | Weinig concrete feiten op de pagina's; de beste feiten (verzendkosten, gratis-grens, levertijd) staan niet als tekst op "Zo werkt WonZo" |
| Structuur | 20 | 14 | Eén h1 per pagina, nette h2's, vraag-koppen op "Zo werkt WonZo" |
| Beeld en media | 15 | 5 | Productfoto's (straks echt), geen video of tabellen buiten de productgegevens |
| Autoriteit en merk | 20 | 7 | Bedrijfsgegevens zichtbaar (KvK, btw, adres): goed. Geen datums, nog geen beoordelingen, merk nog onbekend (niet gemeten) |
| Technische toegang | 20 | 9 | Serverrendering, AI-zoekcrawlers toegelaten; maar **geen sitemap**, en een Googlebot-useragent kreeg 403 (te verifiëren, § 3) |

---

## 2. Per platform

Geen enkel platform is gemeten. Wat volgt is de gereedheid, afgeleid uit de punten hierboven.

| Platform | Gereedheid | Belangrijkste rem |
|---|---|---|
| Google AI Overviews / AI Mode | laag tot matig | Lege catalogus nu, geen sitemap, Googlebot-toegang niet bevestigd |
| ChatGPT Search (`OAI-SearchBot`) | matig | Toegang goed, inhoud dun, merk onbekend |
| Perplexity (`PerplexityBot`) | matig | Toegang goed; Perplexity leunt op vermeldingen in gemeenschappen (Reddit e.d.), die er nog niet zijn |
| Bing / Copilot | laag | Geen sitemap; IndexNow niet ingericht |

---

## 3. Toegang voor crawlers

`robots.txt` (live): `User-Agent: *`, `Allow: /`, `Disallow: /beheer`, `Disallow: /api/`. Er staan geen regels per crawler en **geen `Sitemap:`-regel**.

Daarnaast heb ik `/zo-werkt-wonzo` één keer opgehaald met de useragent van elke crawler (2026-11-21).

**Zoekbaarheid en citaties.** Deze crawlers bepalen of een pagina in de zoekresultaten en AI-antwoorden kan komen:

| Crawler | Wat hij bepaalt | robots.txt | Live antwoord |
|---|---|---|---|
| `Googlebot` | Google Search, AI Overviews, AI Mode | toegestaan | **403** — zie hieronder |
| `OAI-SearchBot` | citeerbaar in ChatGPT Search | toegestaan | 200, volledige pagina |
| `PerplexityBot` | Perplexity-zoeken | toegestaan | 200, volledige pagina |
| `Claude-SearchBot` | citeerbaar in de zoekfuncties van Claude | toegestaan | 200, volledige pagina |
| `Applebot` | Siri, Spotlight, Safari | toegestaan | niet getest |

**Training.** Deze crawlers verzamelen alleen trainingsdata en hebben geen invloed op de zoekbaarheid. Toelaten of blokkeren is een keuze over licenties:

| Crawler | Wat hij bepaalt | robots.txt | Live antwoord |
|---|---|---|---|
| `GPTBot` | training van OpenAI | toegestaan | 200 |
| `ClaudeBot` | training van Anthropic | toegestaan | 200 |
| `Google-Extended` | training en grounding van Gemini/Vertex — **niet** Google Search | toegestaan (geen regel) | n.v.t. (labelt alleen) |
| `CCBot`, `Applebot-Extended` | training (Common Crawl, Apple Intelligence) | toegestaan (geen regel) | niet getest |

**De 403 voor Googlebot is nog geen bewijs van een probleem.** Mijn verzoek kwam van een gewoon IP-adres met de naam "Googlebot", en veel beveiliging weigert juist zulke nagemaakte Googlebots. De echte Googlebot komt van IP-adressen van Google. **Controleer het in Google Search Console** met URL-inspectie en "Live URL testen". Krijgt Google daar ook een 403, dan blokkeert de botbescherming van Hostinger Google. Dan moet die uit, of moeten geverifieerde bots doorgelaten worden.

---

## 4. llms.txt

Ontbreekt (404). Google zegt dat het voor Search niets doet. Ook geen andere grote AI-dienst bevestigt dat hij het gebruikt. **Lage prioriteit**; het kan later, als kleine kaart voor niet-Google-systemen. Een voorbeeld staat in § 9.

---

## 5. Vermeldingen van het merk

Niet gemeten. De winkel is nieuw, dus een vermelding op Wikipedia of Reddit is niet te verwachten. Vermeldingen ontstaan vanzelf door echte klanten en beoordelingen (D-12 staat al), niet door ze te kopen. Een profiel op LinkedIn of Instagram, met een link vanuit de site (`sameAs` in de markering, § 9), helpt AI-systemen het merk WonZo als één bedrijf te herkennen.

---

## 6. Citeerbaarheid per passage

**"Zo werkt WonZo"** (197 woorden in de HTML) is de beste kandidaat. De koppen zijn al vragen ("Waar komen de producten vandaan?", "Hoe lang duurt het?"). De antwoorden zijn alleen vaag:

| Kop | Nu | Wat ontbreekt voor een citeerbaar antwoord |
|---|---|---|
| Waar komen de producten vandaan? | "groothandel in Europa … magazijn in Spanje" | prima; eventueel "dropshipping" en wie de verkoper is (R.M.A. Marketing) |
| Hoe lang duurt het? | "Bij elk product staat een levertijd in werkdagen" | een getal: de gebruikelijke 3–6 werkdagen |
| (ontbreekt) Wat kost verzending? | — | € 5,95; gratis vanaf € 50; grote artikelen eigen verzendkosten per stuk (D-13) |
| Bedenktijd en retourneren | "14 dagen … zodra de winkel open is" | de zinsnede "zodra de winkel open is" weg; wie de retour betaalt (D-09) |
| (ontbreekt) Hoe betaal ik? | — | iDEAL, Apple Pay, Google Pay, creditcard via Mollie (D-05), pas als afrekenen live is |

**Startpagina** (132 woorden): de inleiding is algemeen ("Een overzichtelijk aanbod…"). Eén zin met wat WonZo is, waar het levert en wat het kost, maakt de pagina citeerbaar. Bijvoorbeeld: "WonZo is een Nederlandse webwinkel voor wonen, tuin, buitenleven, sport en dieren; verzending € 5,95, gratis vanaf € 50."

**Productpagina's:** nu niet te beoordelen, want de catalogus is leeg (§ 0). De code levert lopende tekst uit de omschrijving van de leverancier, plus een kenmerkentabel. Die staat in de HTML, ook als hij dichtgeklapt is.

---

## 7. Serverrendering

Goed. Alle pagina's komen als volledige HTML van de server (Next.js). Ook de AI-crawlers die geen JavaScript draaien, kregen de hele pagina (§ 3). Productlijsten worden binnen hetzelfde antwoord nagestuurd en staan dus ook in de ruwe HTML. Uitgeklapte en ingeklapte tekst (`<details>`) staat er allebei in.

---

## 8. Top 5 veranderingen met de meeste impact

1. **De lege winkel oplossen** (§ 0): `CATALOG_SOURCE=mock` tot de eerste ronde klaar is, of de ronde binnen enkele uren afronden. *Zonder producten helpt niets van het onderstaande.*
2. **Een sitemap toevoegen**: `src/app/sitemap.ts` met startpagina, categorieën, subcategorieën, producten en vaste pagina's, met NL/EN-varianten, plus een `Sitemap:`-regel in `robots.ts`. Daarna aanmelden in Google Search Console en Bing Webmaster Tools.
3. **Toegang voor Googlebot bevestigen** in Search Console (§ 3). Zo nodig de botbescherming van Hostinger aanpassen.
4. **Markering voor het bedrijf** (`Organization`/`OnlineStore`) op elke pagina, en de productmarkering aanvullen (§ 9). Dan weten zoekmachines wie de verkoper is en wat verzending en retour kosten.
5. **"Zo werkt WonZo" citeerbaar maken** (§ 6 en § 10): korte antwoorden met concrete getallen. Laat die getallen uit dezelfde bron komen als de rest van de winkel (verzendregel, retourtermijn), zodat ze nooit verouderen.

---

## 9. Markering (structured data)

**Nu:** alleen `Product` op productpagina's (naam, sku, gtin13, merk, foto's, `Offer` met prijs, beschikbaarheid, conditie en levertijd). Geen sterren zonder echte beoordelingen: goed (D-12).

**Toe te voegen** (in de broncode, met waarden uit `src/lib/company.ts`, zodat de markering de pagina volgt):

```json
{
  "@context": "https://schema.org",
  "@type": "OnlineStore",
  "name": "WonZo",
  "legalName": "R.M.A. Marketing",
  "url": "https://wonzo.nl",
  "logo": "https://wonzo.nl/brand/…",
  "email": "info@wonzo.nl",
  "vatID": "NL005516835B45",
  "identifier": { "@type": "PropertyValue", "propertyID": "KvK", "value": "42126738" },
  "address": { "@type": "PostalAddress", "streetAddress": "Thaliastraat 267", "postalCode": "6846 XX", "addressLocality": "Arnhem", "addressCountry": "NL" }
}
```

- **Product → Offer:** `shippingDetails` aanvullen met `shippingRate` (de echte verzendkosten volgens D-13) en `shippingDestination` (NL), en `hasMerchantReturnPolicy` (14 dagen, Nederland) toevoegen. Daarna controleren met Google's Rich Results Test zodra er echte producten staan.
- **Geen FAQ-markering:** Google toont die sinds 2023 alleen bij overheid en zorg. Een gewone vraag-en-antwoordtekst op de pagina is genoeg.
- **Geen `SearchAction`:** Google heeft het zoekvak in de resultaten (sitelinks searchbox) in 2024 stopgezet.
- **`og:image` ontbreekt** op alle gecontroleerde pagina's. Dat is geen AI-signaal, maar wel het plaatje bij elke gedeelde link.

**llms.txt** (optioneel, geen Google-effect):

```text
# WonZo
> Nederlandse webwinkel voor wonen, tuin, buitenleven, sport en dieren (R.M.A. Marketing, KvK 42126738). Levering in Nederland vanuit een magazijn in Spanje.

## Belangrijke pagina's
- [Zo werkt WonZo](https://wonzo.nl/zo-werkt-wonzo): herkomst, levertijd, voorraad, retour
- [Contact](https://wonzo.nl/contact)
- [Algemene voorwaarden](https://wonzo.nl/algemene-voorwaarden)
- [Retourneren](https://wonzo.nl/retour)
```

---

## 10. Voorstellen voor teksten

Allemaal voor "Zo werkt WonZo", in de taalbestanden (NL en EN). Elk antwoord staat op zichzelf en begint met het antwoord.

- **Hoe lang duurt het?** — "De meeste bestellingen zijn binnen 3 tot 6 werkdagen bij je. Ze komen uit het magazijn van onze groothandel in Spanje. De precieze levertijd staat bij elk product, in je winkelwagen en voordat je betaalt."
  *Het getal moet uit de levertijdregel komen (`src/lib/catalog/delivery.ts`). Die is volgens D-13 nog een aanname over de vervoerder, en dat moet eerst bevestigd worden.*
- **Wat kost verzending?** (nieuw) — "Verzending kost € 5,95. Vanaf € 50 aan artikelen is het gratis. Grote artikelen, zoals meubels, hebben eigen verzendkosten per stuk; die staan op de productpagina, vóór de knop."
  *Uit `src/lib/pricing/shipping.ts`, niet met de hand overgetypt.*
- **Bedenktijd en retourneren** — "zodra de winkel open is" weghalen zodra retourneren live is, en verwijzen naar `/retour`.
- **Meta-omschrijving** van "Zo werkt WonZo": nu "Goed om te weten voordat je bestelt." Beter: "Waar onze producten vandaan komen, hoe lang levering duurt, wat verzending kost en hoe retourneren werkt."

---

*Bronnen: de live site (2026-11-21), de broncode van `main`, en `docs/DECISIONS.md` (D-05, D-09, D-12, D-13). Statistieken van derden uit de skill zijn hier bewust niet gebruikt.*
