# Privacy — wat de winkel verwerkt, waarom, en waar het heen gaat

Onderbouwing bij de privacyverklaring op de site. De pagina is voor de
bezoeker; dit bestand zegt **hoe het gecontroleerd is**, zodat niemand het uit
het hoofd hoeft bij te werken.

Juridische uitspraken hieronder zijn `WETTELIJK` met een bron, en worden door
een adviseur bevestigd voordat de privacyverklaring live gaat (D-10). Dit
document is geen juridisch advies.

**De privacyverklaring staat op `/privacy` (`/en/privacy`), 2026-10-15**
(`messages/legal/`, Nederlands beslissend, D-32). Ze volgt dit bestand. Open
staat de bewaartermijn van mailadres en telefoon na levering (D-24): die
staat op de pagina als "nog in te vullen".

Twee vragen die makkelijk door elkaar lopen:

1. **Wat komt er op het apparaat van de bezoeker?** Bepaalt of er een
   toestemmingsbanner moet komen (`WETTELIJK` NL: Telecommunicatiewet art.
   11.7a; EU: ePrivacyrichtlijn art. 5 lid 3).
2. **Wat verwerken wij en wie ontvangt het?** Bepaalt wat er in de
   privacyverklaring staat (`WETTELIJK`: AVG art. 13).

---

## Dataflows

```text
Browser ──► Applicatie ──► Database
                │
                ├──► Betaaldienst
                ├──► Leverancier / groothandel
                ├──► Mailprovider
                ├──► Error tracking / logs
                └──► Analytics (alleen als D-10 dat toestaat)
```

Per flow invullen zodra de partij gekozen is. Een lege cel is een open vraag,
geen "nvt".

| Flow | Gegevens | Doel | Grondslag (AVG art. 6) | Bewaartermijn | Rol ontvanger | Locatie | Versleuteling |
|---|---|---|---|---|---|---|---|
| Browser → applicatie | formuliervelden, IP, user agent | bestelling, beveiliging | b (overeenkomst), f (beveiliging) | IP in logs: `<<LOG_RETENTIE>>` | — | — | TLS |
| Applicatie → database | naam, adres, mail, telefoon, bestelling | levering, administratie | b; c (fiscale bewaarplicht) | `docs/DATAMODEL.md` § Bewaren | eigen (hosting = verwerker) | Nederland (Hostinger, opgave eigenaar 2026-10-15) | TLS naar database; at rest: `<<DB_ENCRYPTIE>>` |
| Applicatie → betaaldienst (Mollie, D-05) | bedrag, ordernummer, order-id en betaal-id (metadata), taal; de klant geeft zijn betaalgegevens rechtstreeks aan Mollie (hosted checkout) | betaling | b | volgens de betaaldienst | doorgaans zelfstandig verwerkingsverantwoordelijke voor de betaling — nog te bevestigen bij Mollie (D-05) | `<<BETAALDIENST_LOCATIE>>` | TLS |
| Applicatie → leverancier (BigBuy) | naam, afleveradres, **mailadres en telefoonnummer** (verplichte velden bij bestellen — `docs/api/LEVERANCIER.md` § 10), artikelen | levering (dropship) | b | volgens de leverancier | verwerker of zelfstandig — vastleggen bij D-01 | `<<LEVERANCIER_LOCATIE>>` | TLS |
| Applicatie → mailprovider (Hostinger, D-29) | mailadres, naam, afleveradres en de bestelling (in de bevestiging) | bevestiging, service | b | volgens de provider | verwerker | `<<MAIL_LOCATIE>>` | TLS (465) of STARTTLS (587), verplicht |
| Applicatie → error tracking | technische context, **geen** persoonsgegevens (`docs/OBSERVABILITY.md`) | stabiliteit | f | `<<ERROR_RETENTIE>>` | verwerker | `<<ERROR_LOCATIE>>` | TLS |
| Applicatie → gratis-postcodedata.nl (D-41, WZ-6; de browser vraagt aan onze server, niet aan de dienst) | alleen **postcode en huisnummer**; geen naam, geen mailadres, geen IP-adres van de klant (de aanvraag komt van ons server-IP) | invulhulp: straat en plaats aanvullen | f (een makkelijker en foutlozer formulier) | het antwoord (adres, straat, plaats; niets dat naar een klant wijst) 24 uur in het geheugen van de server, hoogstens 500 adressen; niet in de database | onbekend; geen voorwaarden of privacyverklaring gevonden; akkoord gebruiker 2026-12-18 (D-41) | onbekend | TLS |
| Browser → eigen statistieken (D-10, eigenaar 2026-10-15) | alleen het pad van de pagina; geen cookie, geen IP-adres, geen bezoeker-id; de sleutel van een statuslink wordt eraf geknipt (`src/lib/stats.ts`) | weten welke pagina's bekeken worden | f | geen persoonsgegeven: geen termijn nodig | eigen (hosting = verwerker) | Nederland (opgave eigenaar, 2026-10-15) | TLS |

**Verwerkersovereenkomst** met elke verwerker (`WETTELIJK`: AVG art. 28).
**Doorgifte buiten de EER** alleen met een geldig mechanisme (AVG hoofdstuk V);
noteer per partij welk.

---

## Op het apparaat van de bezoeker

**Stel dit vast door de code te doorzoeken op élke schrijver** —
`localStorage`, `sessionStorage`, `document.cookie`, `Set-Cookie` — niet door
rond te klikken. Een sleutel die alleen bij het afrekenen ontstaat mis je met
bladeren.

| Sleutel | Soort | Geschreven door | Noodzakelijk? |
|---|---|---|---|
| `wonzo.cart.v1` | localStorage: welke producten en hoeveel (product-id, bron, aantal — geen prijs, geen persoonsgegeven) | `src/components/cart/store.ts` | ja: de winkelwagen die de bezoeker zelf vult |
| `wonzo.code.v1` | localStorage: de tekst van een kortingscode die de bezoeker zelf intypte (geen persoonsgegeven) | `src/components/cart/store.ts` | ja: de code die de bezoeker zelf toepast (D-08); weg bij "Code verwijderen" en na de bestelling |
| `wonzo.theme.v1` | localStorage: `light` of `dark`, alleen als de bezoeker op de knop "Donker" of "Licht" drukte (geen persoonsgegeven) | `src/components/layout/ThemeToggle.tsx`, gelezen door `src/lib/theme.ts` | ja: een instelling die de bezoeker zelf kiest (D-33); zonder keuze wordt er niets opgeslagen |

Aangevuld 2026-11-13 (`wonzo.code.v1` uit D-08 en `wonzo.theme.v1` uit
D-33), weer door `src/` te doorzoeken op `localStorage`. `AANNAME`, te
bevestigen: een keuze die de bezoeker zelf maakt en die alleen in zijn
browser blijft, valt onder de uitzondering "strikt noodzakelijk voor een
dienst waar de gebruiker om vraagt" (Telecommunicatiewet art. 11.7a) — geen
toestemmingsbanner.

Vastgesteld 2026-10-05 door `src/` te doorzoeken (fase 2):
**sessionStorage en cookies worden nergens gebruikt**, ook geen
`Set-Cookie` van de winkel zelf. Een taalcookie is er niet: de taal staat in
de URL (D-32).

Vul ook in wat **niet** gebruikt wordt ("sessionStorage wordt nergens
gebruikt"). Dat is net zo goed een bevinding.

**Zonder toestemming mag** wat strikt noodzakelijk is voor de dienst die de
bezoeker vraagt, of het gevolg van een keuze van de bezoeker zelf:
winkelwagen, taal, thema, sessiecookie van het beheer.

**Toestemming vooraf is nodig** zodra er iets bijkomt dat geen van beide is:
analytics die niet onder een uitzondering valt, advertentiepixels, ingesloten
video, chatwidgets van derden. Dan: weigeren even makkelijk als accepteren, en
**niets laden voordat er gekozen is**.

## Op onze server

**Stel dit vast door de migraties langs te lopen** op kolommen die een persoon
aanwijzen.

| Tabel | Persoonsgegeven | Grondslag | Bewaartermijn | Verdwijnt met de bestelling? |
|---|---|---|---|---|
| `orders` (fase 4) | e-mail, telefoon, voor- en achternaam, straat, huisnummer, postcode, plaats, land | b (levering: BigBuy vraagt naam, adres, mail en telefoon); c (de gegevens waaruit de factuur volgt) | 7 jaar voor wat de factuur draagt (`WETTELIJK`, te bevestigen); telefoon en e-mail zijn niet nodig voor de factuur — korter, D-24 | — (is de bestelling) |
| `order_lines`, `order_events` | geen direct; via de bestelling | b, c | als de bestelling | ja |
| `order_access_tokens` | geen: alleen de hash van een sleutel | b (de klant ziet zijn bestelling zonder account) | als de bestelling, of korter (D-24) | ja |
| `audit_log` | welke klantvelden zijn gewijzigd, niet de waarden (`.claude/rules/beveiliging.md` § Auditlog) | f (verantwoording van wijzigingen) | D-24 | nee — eigen termijn |
| `outbox` | geen: ordernummer en id | b | tot verzonden, daarna D-24 | ja |
| `payments`, `refunds` en hun events (fase 5) | geen direct: bedrag, status, betaalmethode, id bij Mollie | b, c (de betaling hoort bij de administratie) | als de bestelling | ja |
| `provider_events` | geen: id bij Mollie en een status | b | D-24 | nee — eigen termijn |
| `rate_limits` | een **hash** van het IP-adres, niet het adres | f (misbruik van afrekenen tegengaan) | één dag; de dagelijkse taak ruimt op | n.v.t. |
| `supplier_orders`, `supplier_order_events` (fase 6) | geen direct: het ordernummer en het nummer bij BigBuy; naam en adres gaan bij het bestellen uit `orders` naar BigBuy (zie de dataflow hierboven) | b | als de bestelling | ja |
| `invoices` (fase 6) | naam, adres, mailadres en telefoon van de klant — in `snapshot` én in de opgeslagen PDF | c (fiscale bewaarplicht: de factuur) | 7 jaar (`WETTELIJK`, art. 52 AWR, te bevestigen); daarna verwijderen | nee — eigen termijn, langer dan de bestelling |
| `invoice_vat` (fase 6) | geen | c | als de factuur | met de factuur |
| `returns`, `return_lines`, `return_events` (fase 6, D-09) | geen direct, behalve `customer_note`: vrije tekst van de klant, kan van alles bevatten | b (de koop afwikkelen), c (de creditnota volgt eruit) | als de bestelling | ja |
| `shipments` (fase 6) | het trackingnummer: daarmee is bij de vervoerder het adres te vinden | b (de klant laten volgen waar het pakket is) | als de bestelling | ja |
| `reviews` (D-12) | de tekst en de naam die de klant zelf invult; via de bestelling te herleiden | a (de klant kiest zelf om te beoordelen) | tot de klant vraagt hem weg te halen (dan verborgen; echt wissen: nog te bouwen) | nee — eigen termijn |
| `review_tokens` (D-12) | geen: alleen de hash van een sleutel | f (alleen kopers kunnen beoordelen) | als de bestelling | ja |
| `review_optouts` (D-12) | een hash van het mailadres, niet het adres | f (niet opnieuw uitnodigen wie dat niet wil) | zolang er uitnodigingen gaan | nee |
| `discount_redemptions` (D-08) | een hash van het mailadres (niet het adres) en de bestelling waarbij de code is gebruikt | f ("één keer per klant": misbruik van een kortingscode tegengaan) | als de bestelling (D-24) | ja |
| `discount_codes` (D-08) | geen: de code, percentage, voorwaarden en wie hem aanmaakte | — | onbeperkt (geen persoonsgegeven; een oude code komt nooit terug met een andere betekenis) | n.v.t. |
| `page_views` (D-10) | geen: dag, pad en aantal | f | onbeperkt (geen persoonsgegeven) | n.v.t. |
| `admins` (D-07) | naam en mailadres van een beheerder; wachtwoord alleen als scrypt-hash, het TOTP-geheim versleuteld | b (de arbeids- of opdrachtrelatie: toegang tot het paneel), f (beveiliging) | zolang de persoon beheerder is; daarna uitgeschakeld, verwijderen bij D-24 (het logboek verwijst ernaar) | n.v.t. |
| `admin_sessions`, `admin_invites`, `admin_recovery_codes` (D-07) | geen: alleen hashes van sleutels en tijden | f (beveiliging) | sessies tot 12 uur, opgeruimd door de geplande taak; uitnodigingen 30 dagen na het verlopen | n.v.t. |
| `service_checks` (fase 6) | geen: de stand van Mollie en BigBuy, en het tegoed | — | wordt overschreven bij elke meting | n.v.t. |

Vuistregels voor de grondslag (`WETTELIJK`, AVG art. 6 lid 1):

- **b — uitvoering van de overeenkomst**: wat nodig is om te leveren.
- **c — wettelijke plicht**: facturen en de gegevens waaruit ze volgen
  (`WETTELIJK` NL: 7 jaar, art. 52 AWR).
- **f — gerechtvaardigd belang**: beveiligingslogs, "één code per klant". Een
  belangenafweging vastleggen. Let op: "één code per klant" betekent een
  gegeven bewaren nadat de bestelling weg is — zet het als eigen regel in de
  verklaring.

## Ontvangers

| Partij | Wat ze krijgen | Waarom |
|---|---|---|
| BigBuy (Spanje) | naam, afleveradres, mailadres, telefoon, de artikelen | het pakket versturen (dropship) |
| Mollie (Nederland) | bedrag, ordernummer, taal; de betaalgegevens geeft de klant zelf | de betaling |
| Hostinger (servers in Nederland) | alles wat in de database en de mail staat | hosting, database, mail (verwerker) |
| gratis-postcodedata.nl (D-41) | postcode en huisnummer (samen een adres, dus een persoonsgegeven), alleen vanaf onze server; niets over de klant. Rol en locatie: onbekend; geen voorwaarden of privacyverklaring gevonden; akkoord gebruiker 2026-12-18 (D-41) | straat en plaats aanvullen bij het afrekenen; de klant kan altijd zelf invullen |
| IndexNow (api.indexnow.org, gedeeld door Bing, Yandex en anderen; D-39) | **geen persoonsgegevens**: de host, de IndexNow-sleutel en adressen van productpagina's die veranderden | zoekmachines laten weten wat er nieuw is; alleen met `INDEXNOW_KEY`, alleen vanaf de server |

- **De betaaldienst wordt vergeten** als de verklaring dateert van vóór de
  betaalkoppeling. Loop deze lijst na bij elke nieuwe koppeling.
- **"Ontvangers of categorieën van ontvangers"** (AVG art. 13 lid 1 sub e):
  "onze groothandel" mag, verzwijgen niet.
- Staan productfoto's op het domein van de leverancier, dan staat die naam in
  de HTML en `og:image`. Dat los je niet met een tekst op.

## Derden in de browser

Streef ernaar dat de browser met niemand anders praat dan met de winkel en de
betaaldienst. Controleer het in het netwerkpaneel, niet in de code:
lettertypen zelf hosten, externe foto's via de eigen beeldoptimalisatie,
opzoekdiensten (adres) server-side.

| Uitzondering | Waarom het toch mag |
|---|---|
| | |

## Rechten van betrokkenen

Inzage, correctie en verwijdering moeten uitvoerbaar zijn: weet per tabel hoe
je de gegevens van één persoon vindt, en wat je niet mag wissen (fiscale
bewaarplicht) maar wel kunt afschermen.

## Datalek

Beoordelen binnen 72 uur na ontdekking of melding aan de toezichthouder nodig
is (`WETTELIJK`: AVG art. 33). Procedure: `docs/DISASTER_RECOVERY.md` §
Incident.

## Bijwerken

Verandert er iets aan browseropslag, een tabel met persoonsgegevens of een
ontvanger, dan in dezelfde PR: dit bestand, de privacypagina in alle talen, en
de datum "laatst bijgewerkt".
