# Betaalmethode-logo's

Beeldmateriaal van derden voor de plekken waar WonZo de betaalmethodes toont:
onder de knop "Afrekenen" in de winkelwagen en in de voettekst
(`src/components/layout/PaymentMethods.tsx`).

| Bestand | Wat |
|---|---|
| `ideal-wero.svg` | iDEAL \| Wero, horizontaal, geel |
| `apple-pay.svg` | Apple Pay Mark, RGB (`Apple_Pay_Mark_RGB_041619.svg` uit `Apple-Pay-Mark.zip`, `developer.apple.com/apple-pay/marketing`), onbewerkt |
| `google-pay.svg` | Google Pay acceptance mark (`google-pay-mark_800.svg` uit `Google-Pay-Acceptance.zip`, `developers.google.com/pay/api/web/guides/brand-guidelines`), onbewerkt |

Herkomst van de bestanden in WonZo: byte voor byte gekopieerd op 2026-12-18 uit
de map `public/betaalmethodes/` van een ander project van de eigenaar, dat ze op
2026-11-30 (Apple en Google) van de bovengenoemde ontwikkelaarspagina's haalde.
De SHA-256 van elk bestand is gecontroleerd en gelijk aan die van de bron.
De kits zelf zijn hier niet opnieuw gedownload en vergeleken.

## Regels voor het gebruik

- **Onbewerkt.** Niet herkleuren, niet uitrekken, niet losknippen, niet zelf
  natekenen. Staat een logo slecht op een achtergrond, pak dan een andere
  uitvoering uit de kit.
- **Alle logo's even hoog, gemeten aan wat je ziet.** Het merk is 40 px hoog
  (iDEAL | Wero en Apple Pay: vak `h-10`). `google-pay.svg` heeft veel
  witruimte rond de pil (viewBox 1094 x 742, de pil zelf 400 hoog, van y 170
  tot 570): in een vak van 40 px zou de pil 21,6 px zijn. Dat bestand krijgt
  daarom een groter vak, `h-18` (72 px), waarin de pil 38,8 px is. Het bestand
  zelf blijft onbewerkt. De breedte volgt het logo. Verandert een bestand,
  meet dan opnieuw.
- **Vrije ruimte rondom**: een kwart van de hoogte (Apple) en een halve "G"
  (Google). De rij heeft daarvoor ruimte tussen en om de logo's.
- **Geen tegel, geen rand, geen schaduw.** Elk logo brengt zijn eigen vlak mee.
- **`alt` met de naam van de methode** ("iDEAL | Wero", "Apple Pay", "Google
  Pay"), uit `messages/`. Naast de logo's staat altijd de tekst met alle
  methodes, ook "creditcard".

## Wat er niet staat

- **Kaartmerken (Visa, Mastercard).** Mastercard vraagt bij het downloaden
  akkoord met zijn *Artwork Download Agreement*, Visa met zijn *Terms of Use*.
  Dat akkoord geeft de eigenaar, niet de code. "Creditcard" blijft dus tekst.
- **Het logo van Mollie.** WonZo betaalt via Mollie (D-05), maar toont zijn
  logo niet; de tekst op `/zo-werkt-wonzo` noemt de betaalpagina van Mollie.

## Bij een wijziging

Verandert het aanbod van methodes (D-05, `src/lib/payments/mollie.ts`, `METHODS`),
werk dan de tekst in `messages/` (`payment.methods`, `howItWorks.payText`) en
de logo's samen bij. Toon geen methode die de klant op de betaalpagina niet kan
kiezen: dat is een loze belofte.
