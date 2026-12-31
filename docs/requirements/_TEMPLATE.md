# <KEY> — <titel>

Plan volgens `docs/WERKWIJZE.md`. Kopieer dit bestand naar
`<KEY>_<titel>.md` in deze map.

## Briefing

Doel, scope, eisen en aannames uit de skill `opdracht`, en de route (normaal of
zwaar). Eisen en aannames blijven gescheiden.

## Acceptatiecriteria

| # | Criterium | Hoe gecontroleerd |
|---|---|---|

## Analyse (samenvatting van de Analyst)

## Raakt (invarianten en regels)

Welke regels uit `CLAUDE.md` § Absolute invarianten en welke bestanden in
`.claude/rules/` gelden; welke beslissingen (D-NN) dit raakt.

## Besluit en afgewezen opties (met reden)

## Open vragen voor de gebruiker of de eigenaar

## Implementatieplan

| Stap | Bestand | Wijziging |
|---|---|---|

## Componenten en routes

```mermaid
graph TD
  page[src/app/.../page.tsx] --> comp[src/components/...]
```

## Risico's en rollback

## Testaanpak

Unit, integratie, security en handmatig (`docs/TESTEN.md`).

## Status gates

- [ ] GATE 1 plan
- [ ] GATE 2 testresultaat
- [ ] GATE 3 commit en push
- [ ] GATE 4 uitrol (gebruiker) en live gecontroleerd
