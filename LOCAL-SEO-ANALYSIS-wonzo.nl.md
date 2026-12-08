# Lokale SEO-analyse wonzo.nl

**Datum:** 2026-11-21
**Methode:** de live pagina's (startpagina, contact, "Zo werkt WonZo"), de broncode, en `docs/DECISIONS.md`.
**Niet gemeten:** posities in het lokale kaartpakket (geo-grid), vermeldingen in bedrijvengidsen, backlinks en domeinautoriteit. Daarvoor is betaalde software nodig, zoals BrightLocal, Whitespark, DataForSEO of Ahrefs.

**Live opnieuw gecontroleerd (2026-11-21, later op de dag):** de winkel toont nu echte artikelen (11 productlinks op de startpagina; eerder "0 producten"). Wat voor lokale SEO telt, is niet veranderd. Op `main` staat nog commit 65f2596. Er is geen bedrijfsmarkering (0 JSON-LD-blokken op de start- en contactpagina) en geen telefoonnummer. `/sitemap.xml` en `/llms.txt` geven 404. Productpagina's hebben `Product` met `shippingDetails`, maar nog geen `hasMerchantReturnPolicy`. De score blijft 31/100.

---

## Kernconclusie: WonZo is geen lokaal bedrijf

| Vraag | Antwoord | Bron |
|---|---|---|
| Soort bedrijf | **Alleen online.** Geen winkel, geen showroom, geen afhaalpunt, geen bezoek aan huis | De site, D-04 (dropshipping) |
| Waar levert het | Heel Nederland, per post, vanuit een magazijn in Spanje | D-13, "Zo werkt WonZo" |
| Wat is het adres | Thaliastraat 267, Arnhem: het **woon- en vestigingsadres** van de eigenaar, wettelijk verplicht op de site. Geen plek waar klanten komen | D-09 |
| Branche | Webwinkel (wonen, tuin, buitenleven, sport, dieren). Geen van de lokale branches (horeca, zorg, juridisch, diensten aan huis, vastgoed, auto) | De site |

Het grootste deel van lokale SEO (het kaartpakket, het Google-bedrijfsprofiel, "bij mij in de buurt") werkt voor bedrijven die klanten op een plek ontvangen of in een gebied bezoeken. Voor WonZo is dat niet van toepassing. **Wat wel telt:** dezelfde bedrijfsgegevens overal, de wettelijke contactgegevens, vertrouwen (beoordelingen) en zichtbaarheid in heel Nederland (Google Shopping, Bing).

---

## 1. Score lokale SEO: 31/100

Een eigen checklistscore. Voor een webwinkel zonder balie is een lage score hier normaal, en het grootste deel is ook niet de moeite waard om op te lossen.

| Onderdeel | Gewicht | Score | Toelichting |
|---|---|---|---|
| Google-bedrijfsprofiel | 25 | 0 | Geen profiel, en volgens de richtlijnen van Google waarschijnlijk niet toegestaan (zie § 4) |
| Beoordelingen | 20 | 4 | Een eigen systeem is gebouwd (D-12), maar er zijn nog geen beoordelingen; terecht geen sterren in de markering |
| Lokaal op de pagina | 20 | 10 | Naam en adres in de voettekst en op Contact; **geen telefoonnummer**; geen stad in titels, wat hier ook niet hoort |
| Gelijke gegevens en vermeldingen | 15 | 9 | Pagina en markering gelijk (na de merge van de SEO-branch); telefoon ontbreekt; vermeldingen niet gemeten |
| Markering | 10 | 7 | `OnlineStore` met adres, KvK en btw staat klaar op de branch, nog niet live. Het juiste type, en bewust geen `LocalBusiness` |
| Lokale autoriteit | 10 | 1 | Geen keurmerk, Kamer van Koophandel-vermelding of pers zichtbaar |

---

## 2. Soort bedrijf
**Alleen online.** Het adres staat er omdat de wet het eist (BW 3:15d, ACM), niet omdat klanten er langs mogen komen. Kaartinsluiting, routebeschrijving en openingstijden zijn dus niet van toepassing.

## 3. Branche
Webwinkel. Er is geen lokale branche herkend, dus er gelden geen branchechecks (`Restaurant`, `LegalService` …). Het juiste schema-type is `OnlineStore`, en dat staat klaar.

## 4. Google-bedrijfsprofiel
| Signaal | Gevonden |
|---|---|
| Profiel, kaart of reviewwidget op de site | nee |
| Openingstijden | nee (niet van toepassing) |

**Advies: geen bedrijfsprofiel aanmaken op het woonadres.** De richtlijnen van Google vragen dat een bedrijf klanten persoonlijk ontmoet, op het adres of in een servicegebied. Volgens die richtlijnen komen bedrijven die alleen online werken niet in aanmerking (`GEDOCUMENTEERD`, de richtlijnen voor bedrijfsprofielen bij Google; nalezen vóór een besluit). Een profiel dat niet aan de regels voldoet, kan worden opgeschort. Bovendien zet zo'n profiel een woonadres op de kaart, met een pin.

Voor **Bing Places** en **Apple Bedrijven** geldt in de kern hetzelfde: het zijn kaartdiensten voor plaatsen.

## 5. Beoordelingen
| | Stand |
|---|---|
| Aantal | 0. De winkel verkoopt nog niet |
| Systeem | Eigen beoordelingen voor de winkel en de artikelen, met een uitnodiging 7 dagen na de aflevering (D-12) |
| `aggregateRating` | Bewust niet zolang er geen echte beoordelingen zijn (D-12): **goed** |
| Selectief vragen ("review gating") | Niet gevonden. De uitnodiging gaat naar iedereen, behalve bij een retour die niet is afgewezen (D-12, te bevestigen) |
| Reageren als beheerder | Gebouwd |

## 6. Gelijke bedrijfsgegevens (NAP)

| Bron | Naam | Adres | Telefoon |
|---|---|---|---|
| Voettekst (live) | WonZo · R.M.A. Marketing | Thaliastraat 267, 6846 XX Arnhem | **—** |
| Contactpagina (live) | WonZo / R.M.A. Marketing | idem | **—** (alleen mail: info@wonzo.nl) |
| Markering `OnlineStore` (branch, nog niet live) | WonZo / R.M.A. Marketing | idem, in delen | — |
| Google-bedrijfsprofiel | — | — | — |

Naam en adres zijn overal gelijk. Ze komen uit één plek in de code (`src/lib/company.ts`), dus ze kunnen niet uit elkaar lopen.

**Telefoonnummer: wettelijk mogelijk verplicht.** Sinds de Omnibus-richtlijn noemt de informatieplicht voor verkoop op afstand het telefoonnummer van de handelaar, naast het adres en het e-mailadres (Richtlijn 2011/83/EU art. 6 lid 1 sub c, in Nederland BW 6:230m). Dit is `WETTELIJK — te bevestigen door een adviseur`. Is het nodig: een zakelijk nummer, niet je privénummer, in `company.ts`. Dan staat het in de voettekst, op Contact (als `tel:`-link) en in de markering.

## 7. Vermeldingen
Niet gemeten. Voor een webwinkel tellen niet Yelp of de BBB (Amerikaans), maar:
- **KvK**: de inschrijving is er (42126738). Zorg dat de website daar vermeld staat.
- **Google Merchant Center** (gratis producten in Google Shopping): landelijke zichtbaarheid. Dit vraagt een productfeed, of een goede productmarkering plus verzend- en retourinstellingen.
- **Bing Webmaster Tools** met de sitemap: Bing voedt Copilot, en volgens de skill ook ChatGPT. Dat laatste is niet gemeten.
- **Social-mediaprofielen**, zodra die er zijn. Voeg ze dan toe als `sameAs` in de markering.

## 8. Markering (schema)
**Live nu:** alleen `Product` op productpagina's. Geen bedrijfsmarkering.
**Klaar op `feature/seo-sitemap-markering`:** `OnlineStore` op elke pagina, met `legalName`, `vatID`, KvK als `identifier`, `PostalAddress`, `email`, `logo` en `areaServed: NL`. Bewust **niet** `LocalBusiness`: dat zegt dat klanten er langs kunnen komen. Ook geen `geo` en geen `openingHoursSpecification`, om dezelfde reden.

Zodra er een zakelijk telefoonnummer is, komt erbij:

```json
"telephone": "+31 …"
```

## 9. Locatiepagina's
Niet van toepassing. Er is één vestiging, en het is een webwinkel. **Geen stadspagina's maken** ("webshop Arnhem", "woonaccessoires Utrecht"): voor een winkel die overal hetzelfde levert, zijn dat inwisselbare doorway-pagina's, en Google kan daarop afwaarderen.

---

## 10. Top 10 acties

| # | Prioriteit | Actie | Waarom |
|---|---|---|---|
| 1 | **Kritiek** | Telefoonnummer: laat een adviseur bevestigen of het verplicht is, en zo ja een zakelijk nummer toevoegen (`company.ts` → voettekst, Contact, markering) | Wettelijke informatieplicht (te bevestigen), en het hoort bij complete bedrijfsgegevens |
| 2 | **Hoog** | `feature/seo-sitemap-markering` mergen en uitrollen | De bedrijfsmarkering, de sitemap en de betere productmarkering staan nu niet live |
| 3 | **Hoog** | **Geen** bedrijfsprofiel bij Google, Bing Places of Apple op het woonadres | Webwinkels zonder balie komen er volgens de richtlijnen niet voor in aanmerking; risico op opschorting, en privacy |
| 4 | **Hoog** | Sitemap aanmelden in Google Search Console en Bing Webmaster Tools | Ontdekking in heel Nederland, en Bing voedt Copilot |
| 5 | Middel | Google Merchant Center (gratis vermeldingen) met verzend- en retourinstellingen gelijk aan D-13 en de 14 dagen | Zichtbaar in Google Shopping, landelijk |
| 6 | Middel | Beoordelingen laten binnenkomen na de livegang (de uitnodiging is gebouwd), en erop reageren | Vertrouwen; daarna `aggregateRating` (apart te kiezen, D-12) |
| 7 | Middel | De website laten vermelden bij de KvK-inschrijving | Dezelfde gegevens bij de officiële bron |
| 8 | Laag | Social-mediaprofielen (Instagram of Facebook) met dezelfde naam, adres en KvK, en als `sameAs` in de markering | Herkenning als één bedrijf, ook door AI-diensten |
| 9 | Laag | Later een keurmerk (bijv. Thuiswinkel Waarborg) | D-35 noemt een keurmerk "later"; vertrouwen en een autoriteitssignaal |
| 10 | Laag | Geen stadspagina's, geen kaart en geen openingstijden toevoegen | Doorway-risico en misleidend voor een bedrijf zonder balie |

---

## Wat deze analyse niet kon beoordelen
- **Posities in het lokale kaartpakket en geo-grid**: niet zinvol zonder profiel; meten kan met BrightLocal of Local Falcon.
- **Vermeldingen en gegevensverzamelaars**: BrightLocal Citation Tracker, Whitespark of Yext.
- **Backlinks en domeinautoriteit**: Ahrefs, Semrush of Majestic.
- **Statistieken van het bedrijfsprofiel**: er is geen profiel.
- **Wat de echte Googlebot ziet**: Google Search Console. In de GEO-analyse kreeg een nagemaakte Googlebot een 403 van Hostinger.

*Statistieken van derden uit de skill (Whitespark, BrightLocal …) staan hier bewust niet in: ze gaan over lokale bedrijven, en WonZo is er geen.*
