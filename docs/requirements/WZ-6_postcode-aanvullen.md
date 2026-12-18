# WZ-6 — Adres aanvullen op postcode en huisnummer

Plan volgens `docs/WERKWIJZE.md`. Het bouwt op D-41, met de antwoorden van de gebruiker van 2026-12-18:
- de aanvraag loopt via de eigen server;
- de gebruiker gaat akkoord met de ontvanger;
- alleen Nederland.

De analyse is van de Analyst, op branch `feature/wz-5-seo-metadata-en-links` (`2b8b546`), 2026-12-18. WZ-6 staat op een eigen branch, `feature/wz-6-postcode-aanvullen`. Die is vertakt van de WZ-5-branch, omdat WZ-5 nog niet gemerged was en de antwoorden bij D-41 daarin staan.

## Doel

Een klant die bij het afrekenen een geldige postcode en een huisnummer invult, krijgt straat en plaats vanzelf ingevuld. Dat gebeurt via de API van gratis-postcodedata.nl.

Vul je minder in, dan maak je minder fouten. `docs/SCHERMEN.md` vraagt dit al: "vul aan wat je automatisch kunt opzoeken".

## Acceptatiecriteria

- [ ] **AC1 Aanvullen.**
  - Zodra postcode (Nederlands formaat) en huisnummer allebei geldig zijn, vult het formulier straat en plaats in.
  - Dat gebeurt bij het verlaten van het huisnummerveld, of na 600 ms stilte.
  - Hetzelfde adres wordt in dezelfde sessie niet opnieuw opgevraagd.
- [ ] **AC2 Via de eigen server.**
  - De browser praat alleen met `POST /api/address`. Alleen postcode en huisnummer gaan naar de dienst.
  - Geen naam, geen e-mail en geen IP-adres van de klant.
  - Geen postcode of huisnummer in een URL van onze site of in onze logs.
  - De CSP verandert niet.
- [ ] **AC3 Nooit blokkeren.**
  - Straat en plaats blijven altijd te bewerken.
  - Bij 404, 429, 503, een timeout van 3,5 s of een ongeldig antwoord gaat de klant gewoon verder, met een neutrale melding.
  - De bestelling wordt op de server gecontroleerd zoals nu (`parseCustomer`). Geld en de snapshot veranderen niet.
- [ ] **AC4 Niet overschrijven** wat de klant zelf typte (vraag 2). Alleen lege velden, of velden die eerder door het aanvullen zijn ingevuld, krijgen de nieuwe waarde.
- [ ] **AC5 Meerdere resultaten** (appartementen, toevoegingen) (vraag 1).
  - Hebben alle resultaten dezelfde straat en plaats, dan wordt aangevuld.
  - Verschillen ze, dan wordt niets aangevuld, en staat er een melding om het zelf in te vullen.
- [ ] **AC6 Alleen Nederland.** Een resultaat met `country` anders dan `nl` wordt genegeerd. Belgische postcodes komen niet door de bestaande validatie.
- [ ] **AC7 Toegankelijk.**
  - Eén melding onder het huisnummer, met `role="status"`. Het element staat altijd in de DOM en heeft een gereserveerde hoogte, zodat de pagina niet verspringt.
  - Mogelijke meldingen: "Adres opzoeken…", "Straat en plaats ingevuld. Je kunt ze aanpassen.", "We vonden dit adres niet…" en "Opzoeken lukt nu niet…".
  - De focus verplaatst niet, en het aanvullen zet geen `aria-invalid`.
  - Teksten in NL en EN met dezelfde sleutels. axe geeft 0 overtredingen.
- [ ] **AC8 Misbruik en limiet.**
  - Per bezoeker hoogstens 30 aanvragen per 10 minuten.
  - Voor de hele winkel hoogstens 50 per minuut, onder de 60 van de dienst.
  - Daarboven geeft onze route een 429 zonder de dienst aan te roepen.
  - De Origin-controle werkt zoals bij `/api/checkout`.
- [ ] **AC9 Privacy.** `docs/PRIVACY.md` krijgt:
  - een regel bij de dataflows;
  - de ontvanger, met "geen voorwaarden of privacyverklaring gevonden; akkoord gebruiker 2026-12-18";
  - de openbare privacyverklaring in NL en EN, met een nieuwe datum.

## Analyse (samenvatting van de Analyst)

- **Het formulier.**
  - Het staat in `CustomerFields.tsx` en `CheckoutView.tsx` (client). De volgorde is al postcode → huisnummer → straat → plaats.
  - Huisnummer en toevoeging zitten in één veld (`houseNumber`, met de regex in `src/lib/orders/customer.ts:44`).
  - Client en server gebruiken allebei `parseCustomer`.
  - Zonder JavaScript is er geen afrekenformulier (de winkelwagen staat in de browser). Het aanvullen is dus altijd een toevoeging bovenop het JS-formulier.
- **De dienst.**
  - GEMETEN 2026-12-18 (1 aanroep, `1012JS/1`): het antwoord is een **array**. `postcode` komt met een spatie terug, `huisnummer` als getal, en `country` is `"nl"`.
  - Een toevoeging gaat mee in het pad. Meerdere resultaten zijn mogelijk (GEDOCUMENTEERD).
  - 400, 404, 429 en 503 zijn niet gemeten: AANNAME tot de stub-tests en de meting na livegang.
- **Patroon.**
  - De route volgt het voorbeeld van `src/app/api/checkout/route.ts`: `fromOwnSite`, `readJson`, `allowHit` en `json`.
  - De fetch volgt het voorbeeld van `src/lib/catalog/bigbuy/client.ts:63-65`: `AbortSignal.timeout` en `no-store`.
  - Er komt geen nieuwe dependency, ook geen zod.
- **Testen.**
  - Het afrekenformulier is in de e2e-omgeving niet bereikbaar (`CHECKOUT_ENABLED=false`, geen database).
  - Er is geen jsdom of Testing Library.

## Raakt (invarianten en regels)

- D-41 (blijft OPEN; Claude zet niets op DECIDED), D-14, D-28, D-32.
- `.claude/rules/beveiliging.md`: elke invoer gaat door een schema, Origin-controle bij POST, een rate limit op een externe call, geen persoonsgegevens in een URL of log, en SSRF uitgesloten (vaste host, alleen gevalideerde waarden in het pad).
- `.claude/rules/frontend.md`: de toestanden, tokens en teksten in `messages/`.
- `.claude/rules/database.md`: een cache in het geheugen mag, omdat die reproduceerbaar is en geen bedrijfsstaat bevat.
- Geld, de snapshot, statussen en idempotentie worden **niet** geraakt.

## Besluit en afgewezen opties (met reden)

- **POST in plaats van GET.**
  - Met GET komen postcode en huisnummer in de URL, en dus in de logs van de server en het CDN (`beveiliging.md`: "niet in een URL").
  - Verworpen: GET met een cache in de browser.
- **Een korte timeout (3,5 s) zonder retry.**
  - Het is een hulpmiddel bij het invullen: de klant moet door kunnen typen.
  - Een retry verbruikt de 60 per minuut die alle klanten samen hebben.
  - Verworpen: het patroon van 8 s met 2 retries uit `SUPPLIER_RESILIENCE.md`, dat bedoeld is voor de inkoop.
- **Een pure toestandsmachine in `src/lib/address/`.**
  - Het gedrag (wanneer opvragen, wat invullen, welke melding) wordt zo zonder DOM unit-getest.
  - Verworpen: alle logica in de hook (dan niet te testen).
- **Niet gebruikt:** `/api/postcode/{postcode}` zonder huisnummer, lat/lon, gemeente en provincie. Die zijn niet nodig.

## Open vragen voor de gebruiker (GATE 1)

1. **Meerdere resultaten:** aanvullen als straat en plaats bij alle resultaten gelijk zijn, en anders niets aanvullen (AC5)?
2. **Niet overschrijven** wat de klant zelf typte (AC4)?
3. **Grenzen:** 30 aanvragen per 10 min per bezoeker, 50 per minuut voor de hele winkel, een timeout van 3,5 s en geen retry (AC8)?
4. **Cache:**
   - Een adres dat al is opgevraagd, wordt 24 uur in het geheugen van de server bewaard (hoogstens 500 adressen), zodat het niet opnieuw naar de dienst gaat.
   - Alleen postcode, huisnummer, straat en plaats, zonder iets dat naar een klant wijst.
   - Of liever geen servercache?
5. **Testen:**
   - Unittests op de toestandsmachine en de route, en integratietests met een stub van de dienst (nooit de echte dienst).
   - Daarnaast één handmatige controle in de lokale winkel met afrekenen aan.
   - Geen Playwright-test: daarvoor is een testwinkel met database en betaalprovider nodig, en dat is te groot voor deze story.

## Implementatieplan

1. **Eerst de tests** (rood):
   - de parser van het antwoord van de dienst: array, leeg, `country`, ontbrekende velden, verkeerde types;
   - de normalisatie;
   - de toestandsmachine: wanneer opvragen, en de regels voor overschrijven en meerdere resultaten;
   - de route met een stub: 200, leeg, 404, 400, 429, 503, timeout, ongeldige JSON, rate limit (per bezoeker en voor de winkel), Origin, cache, en geen postcode in de logregel;
   - een test die vastlegt dat tests de echte host nooit raken.
2. `POSTCODE` en `HOUSE_NUMBER` exporteren uit `customer.ts`, of een gedeelde functie, zodat formulier, server en aanvullen één definitie hebben.
3. `src/lib/address/`:
   - de client van de dienst: vaste host, basis-URL te overschrijven voor de stub, timeout, en het antwoord netjes ontleed;
   - de parser;
   - de cache: een LRU met TTL;
   - de toestandsmachine.
4. `src/app/api/address/route.ts`: POST, Origin, `readJson`, schema, de twee limieten via `allowHit` en de vaste antwoordvormen `found`, `not-found`, `unavailable` en `rate-limit`. Werkt de database niet, dan staat de route niet open: zonder limiet geen aanvraag naar de dienst.
5. Een hook in `CheckoutView` en `CustomerFields`: debounce, `AbortController`, de melding met `role="status"` en gereserveerde hoogte.
6. Teksten in `messages/nl.json` en `messages/en.json`.
7. `docs/PRIVACY.md` en de openbare privacyverklaring (NL en EN), met de datum.
8. Lint, typecheck, de tests en `check-messages`.

## Componenten en routes

- Nieuw:
  - `src/app/api/address/route.ts`
  - `src/lib/address/*`
  - de tests in `tests/unit/` en `tests/integration/`, met een fake van de dienst
- Gewijzigd:
  - `CustomerFields.tsx`
  - `CheckoutView.tsx`
  - `src/lib/orders/customer.ts` (alleen een export)
  - `messages/*.json`
  - `docs/PRIVACY.md`
  - de pagina('s) van de privacyverklaring

## Risico's en rollback

- **Verkeerd aangevuld adres:** de klant ziet het in het bewerkbare veld vóór het betalen. Bij twijfel (meerdere resultaten) wordt er niets aangevuld.
- **De dienst ligt eruit of zit aan de limiet:** de klant vult het zelf in. Na livegang meten of 60 per minuut genoeg is (D-41).
- **AVG:** de ontvanger heeft geen voorwaarden of privacyverklaring (akkoord gebruiker). Voor de adviseur blijft het een open punt.
- **Rollback:** de hook uitzetten met één regel, of de commit terugdraaien. Er is geen migratie en geen opgeslagen staat.

## Testaanpak

- De tester meet de baseline vóór de engineer begint.
- Na afloop:
  - unit- en integratietests;
  - axe op de afrekenpagina zoals die nu te bereiken is;
  - een handmatige controle in de lokale checkout met `CHECKOUT_ENABLED=true`, alleen met toestemming van de gebruiker. Daarbij gaan een paar echte aanvragen naar de dienst, met een openbaar adres.
- De specialistcheck is een review op beveiliging en privacy door de reviewer.

## Status gates

- [x] GATE 1 plan (GO gebruiker 2026-12-18; de vijf voorstellen akkoord, en toestemming voor de handmatige controle met een paar echte aanvragen naar de dienst)
- [x] GATE 2 testresultaat (GO gebruiker 2026-12-18, inclusief de drie wijzigingen uit de review)
- [x] GATE 3 commit en push (GO gebruiker 2026-12-18)
- [ ] GATE 4 uitrol (gebruiker) en live gecontroleerd
