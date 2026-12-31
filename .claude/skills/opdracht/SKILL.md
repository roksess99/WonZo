---
name: opdracht
description: Zet een ruwe, informele of onvolledige prompt om naar een professionele briefing voor Claude Code en de agents. Gebruik dit bij elke nieuwe opdracht om iets te bouwen, wijzigen, fixen, ontwerpen of onderzoeken, vóór je begint. Niet voor vragen of korte vervolgberichten.
argument-hint: "[alleen] <je opdracht in eigen woorden>"
---

# Van ruwe prompt naar briefing

De gebruiker typt snel, in spreektaal, met typefouten en soms Nederlands en Engels door elkaar. Zoek de bedoeling, niet de letter.

Begint de invoer van `/opdracht` met `alleen`? Lever dan alleen de briefing in een codeblok en stop. Voer niets uit.

## Stappen

1. **Lees de bedoeling.** Wat wil de gebruiker aan het eind kunnen zien of doen? Staan er meerdere opdrachten in één bericht, splits ze dan en houd ze allemaal vast.
2. **Vul gaten uit het project, niet uit je fantasie.** Kijk in `docs/DECISIONS.md`, `docs/requirements/`, het regelbestand in `.claude/rules/`, de code en het gesprek. Zoek op waar "de knop" of "die pagina" naar verwijst.
3. **Toon de briefing** in onderstaand formaat, als bericht aan de gebruiker. Bij normaal en zwaar doe je dat vóór je eerste wijziging of agent, zodat de gebruiker op tijd kan bijsturen. Bij klein ga je direct aan het werk en noem je de aannames in je eindbericht.
4. **Vraag alleen wat je echt blokkeert.** Dat is zo als het antwoord het resultaat wezenlijk verandert, je het niet kunt opzoeken en een verkeerde gok duur is. Stel dan maximaal 3 vragen in één keer, met een aanbevolen keuze. **Altijd vragen, nooit aannemen:** een beslissing die in `docs/DECISIONS.md` niet `DECIDED` is, en elke keuze over geld, beleid, wet of persoonsgegevens (`CLAUDE.md` § Werkprincipes). Een detail van de uitvoering los je op met een redelijke aanname; noteer die.
5. **Kies de route** (`docs/WERKWIJZE.md` § Routes) en ga aan het werk. Wacht niet op akkoord voor de briefing zelf.

## Formaat

Laat regels weg die niets toevoegen. Een kleine opdracht heeft genoeg aan Doel, Klaar als en Route.

```
**Doel:** het resultaat voor de gebruiker of bezoeker, in één zin
**Context:** pagina's, bestanden en eerder werk waar dit over gaat (geverifieerde paden)
**Scope:** wat er wel bij hoort, en wat nadrukkelijk niet
**Eisen:** wat de gebruiker letterlijk vroeg, puntsgewijs
**Aannames:** wat jij hebt ingevuld (de gebruiker kan dit corrigeren)
**Klaar als:** controleerbare criteria, elk met hoe je het controleert
**Route:** klein / normaal / zwaar, met de agents die je inzet
```

## Regels

- **Eisen en aannames blijven gescheiden.** Wat de gebruiker niet zei, staat nooit onder Eisen.
- **Vaag wordt meetbaar.** Zie de tabel. Je vertaling is een aanname.
- **Niets kwijtraken.** Loop aan het eind de oorspronkelijke tekst na: elke wens staat in de briefing.
- **Niet opblazen.** Een verzoek om één knop wordt geen redesign.

| De gebruiker zegt | Vertaal naar |
|---|---|
| "maak het mooier / professioneler" | benoem wat er nu schort (hiërarchie, witruimte, contrast, consistentie) en verbeter dat |
| "het werkt niet" | reproduceer: welke pagina, welke stap, wat gebeurt er en wat had moeten gebeuren |
| "sneller" | meet eerst (LCP, INP, bundlegrootte) en noem een doelwaarde |
| "maak het af" | zoek op wat er openstaat (plan, open punten in de code, ontbrekende staten) en som dat op |
| "zoals bij <site>" | benoem welk aspect: indeling, werking of sfeer. Kopieer geen content of merk |
| "etc.", "en zo" | vul alleen de voor de hand liggende gevallen in, als aanname |

## Voorbeeld

Invoer: `de winkelwagen doet raar op mobiel als je iets weghaalt en maak die knop ook ff groter`

```
**Doel:** een product verwijderen uit de winkelwagen werkt goed op mobiel, en de knop is makkelijk te raken.
**Context:** de winkelwagenregel in `src/components/cart/`, gebruikt op `/winkelwagen`
**Eisen:**
- fout bij verwijderen op mobiel oplossen
- "die knop" groter maken
**Aannames:** "die knop" is de verwijderknop; groter betekent minimaal 44×44px klikvlak.
**Klaar als:**
- op 360px breed verdwijnt een verwijderd product direct en klopt het totaal (Playwright of handmatig)
- het klikvlak van de knop is minimaal 44×44px (gemeten)
**Route:** klein. Eerst reproduceren, dan fixen.
```

## Doorgeven aan een agent

Een subagent ziet dit gesprek niet. Geef hem daarom altijd mee:

1. het doel en de criteria die voor hem gelden;
2. de letterlijke tekst van de gebruiker, als de formulering ertoe doet;
3. paden naar plan, spec en relevante bestanden, geen geplakte bestanden;
4. wat al vaststaat of is uitgesloten, zodat hij het niet opnieuw uitzoekt;
5. de grenzen: wat hij niet mag wijzigen;
6. wat hij moet opleveren, en waar.
