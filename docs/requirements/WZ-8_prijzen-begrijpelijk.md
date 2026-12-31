# WZ-8 — Prijzenpagina begrijpelijk

Vraag van de gebruiker (2026-12-31): "Deze vind ik ook zelf complex, wat zie ik ?
wat bedoel je met opslag ? ga ik mijn prijzen verhogen of verlagen ? heoveel is
dat in euro?" Route: normaal. Vervangt voor deze pagina § Prijzen in
`WZ-7_ux.md` en correctie 12 in het plan van WZ-7.

## Waarom het nu misgaat (`GEMETEN` 2026-12-31, dev-database, 338 artikelen)

Alle velden zijn leeg, dus de adviesprijs geldt. Daar zit al veel opslag in: bij
het voorbeeldartikel per subcategorie 32 tot 610 %. Wie "30" invult en denkt er
30 % bij te doen, maakt bijna alles goedkoper (vouwtafel € 24,90 → € 12,41). De
pagina zegt dat pas na "Controleren", als een rij pijlen zonder "goedkoper".

## Grenzen

- `priceProduct`, de prijsregel, de ondergrens, `savePriceRules`, `actions.ts`,
  veldnamen, versiecontrole en de bevestiging blijven gelijk.
- Alle bedragen op het scherm komen uit `priceProduct`, geen eigen formule. De
  afgeleide delen (opslag, btw) tellen op de cent op tot de prijs.
- Bedragen zonder acties, en dat staat erbij.
- Geen nieuw pakket, kleur of token. Hoger of lager staat er altijd in woorden,
  niet alleen met een kleur of pijl.

## Ontwerp, van boven naar beneden

1. **Intro:** "Hier bepaal je hoeveel je bovenop de inkoopprijs rekent."
2. **Kaart "Zo komt een prijs tot stand":**
   - "Opslag is het bedrag dat jij bovenop de inkoopprijs zet. Daaruit betaal je
     ook de kosten van Mollie, een deel van de verzending en retouren. Wat
     overblijft, is je winst."
   - Een rekenvoorbeeld met een echt artikel, dat meerekent met wat er is
     ingevuld: Inkoop bij BigBuy · Jouw opslag (x %) · Btw (21 %) · **De klant
     betaalt**. Bij een adviesprijs: "Opslag in de adviesprijs (161 %)".
3. **Kaart "Jouw opslag":**
   - Eerst wat er nu geldt: "Nu gebruik je de adviesprijs van BigBuy" of "Nu
     reken je standaard x % opslag". Met een lege standaardopslag erbij: "Daar
     zit meestal rond {mediaan} % opslag in. Vul je minder in, dan worden je
     prijzen lager."
   - Veld "Standaardopslag (%)", met "Leeg = de adviesprijs van BigBuy".
   - Meteen eronder, tijdens het typen, het gevolg voor de hele winkel: "Van de
     338 artikelen worden er 320 goedkoper, 10 duurder en blijven er 8 gelijk."
     Zolang niets gewijzigd is: "Je hebt nog niets gewijzigd."
4. **Per subcategorie** een blok (telefoon) of rij (vanaf `md`): naam, aantal,
   veld, en een echt artikel: "Vouwtafel: nu € 24,90 → wordt € 12,41 (€ 12,49
   goedkoper)". Ongewijzigd: "Vouwtafel: € 24,90". Is het veld leeg, dan zegt het
   wat er dan geldt ("standaard: 50 %" of "adviesprijs, meestal rond 161 %").
   "Ruimte voor korting" blijft, met een begrijpelijke naam: "Hoogste korting
   zonder onder de kostprijs te komen".
5. **"Betaalkosten per stuk"** en de ondergrens bij elkaar, onder de
   categorieën: "De winkel verkoopt nooit onder deze grens: inkoop plus
   betaalkosten, plus btw. Verzending en retouren zitten er niet in."
6. **Controleren:** eerst de samenvatting (hoeveel goedkoper, duurder, gelijk).
   Wordt er iets goedkoper, dan een oker melding: "Let op: 320 artikelen worden
   goedkoper." Dan de wijzigingen en per gewijzigde categorie het voorbeeld met
   het verschil in euro's. Knop "Ja, opslaan".
7. De lijst met artikelen op de ondergrens blijft.

Een ongeldig of half getypt percentage geeft geen rekenvoorbeeld maar de
melding bij het veld, en nooit een verkeerd bedrag.

## Klaar als

| | Criterium | Bewijs |
|---|---|---|
| AC-1 | Samenvatting, voorbeeld en verschil volgen `priceProduct`, ook met ondergrens en afwijkende opslag | unit-tests op pure functies |
| AC-2 | Inkoop + opslag + btw = de prijs, op de cent, ook op de ondergrens | unit-test |
| AC-3 | "30" typen toont vóór "Controleren" dat prijzen dalen, in euro's en woorden | browser |
| AC-4 | De verstuurde velden zijn gelijk aan voorheen; niets verstuurd vóór "Ja, opslaan" | browser, POST geblokkeerd |
| AC-5 | Geen zijwaarts scrollen op 320 tot 1280 px, klikdoelen 44 px, axe schoon | browser |
| AC-6 | Typen blijft vlot met alle artikelen | gemeten |
| AC-7 | lint, typecheck, test, messages, validate, build groen | `check.mjs` |

## Status gates

- [x] GATE 1: de gebruiker vroeg om deze pagina (2026-12-31)
- [x] GATE 2 testresultaat (gebruiker, 2026-12-31)
- [x] GATE 3 commit en push (gebruiker, 2026-12-31)
- [ ] GATE 4 uitrol (gebruiker)
