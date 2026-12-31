# Herkomst van de externe skills

`opdracht` en `skills-bijwerken` zijn van de agent-kit; `opdracht` is aangepast aan WonZo. De `seo` en `seo-*`-skills (claude-seo) horen hier niet bij en blijven lokaal. De overige skills zijn kopieën van openbare bronnen. De exacte versie per skill staat in `bronnen.json`.

| Skill | Bron | Licentie |
|---|---|---|
| react-best-practices, composition-patterns, web-design-guidelines | github.com/vercel-labs/agent-skills | MIT (volgens de README) |
| accessibility, core-web-vitals, performance | github.com/addyosmani/web-quality-skills | MIT |
| systematic-debugging | github.com/obra/superpowers | MIT |
| cro, copywriting, schema, ai-seo | github.com/coreyhaines31/marketingskills | MIT |
| playwright-best-practices | github.com/currents-dev/playwright-best-practices-skill | MIT |
| owasp-security-review | github.com/getsentry/skills (`security-review`) | Apache 2.0; referenties CC BY-SA 4.0 (OWASP) |
| frontend-design | github.com/anthropics/skills | Apache 2.0 |

**Aangepast:** `name` is gelijk aan de mapnaam, en `disable-model-invocation: true` is toegevoegd. Daardoor kosten ze geen tokens zolang ze niet gebruikt worden: een agent leest ze via het pad, en jij kunt ze starten met `/<naam>`. De bestanden in `weglaten` (`bronnen.json`) worden niet meegenomen.

## Automatisch bijwerken

Bij de start van een sessie controleert `.claude/scripts/update-skills.mjs` op de achtergrond de bronnen, hooguit eens per 3 dagen. Een update wordt vanzelf overgenomen bij een volgende sessie, als hij:

- 7 dagen ongewijzigd online staat, gerekend vanaf het moment dat dit project hem voor het eerst zag;
- alleen tekst wijzigt, geen scripts, configuratie of licentie;
- geen verdachte tekst toevoegt, zoals downloads, installaties of verborgen instructies;
- geen bestand weghaalt waar een agent naar verwijst;
- geen eigen aanpassing van jou overschrijft.

De rest wacht op akkoord; beoordeel die met `/skills-bijwerken`. De tekstcontrole is een vangnet, geen garantie.

| Doel | Commando |
|---|---|
| Stand bekijken | `node .claude/scripts/update-skills.mjs --status` |
| Vorige versie terugzetten | `node .claude/scripts/update-skills.mjs --undo <skill>` |
| Automatisch bijwerken uitzetten | `"automatisch": false` in `bronnen.json` |

**Delen:** geef je de kit door, laat dan de licentiebestanden staan. Voor de OWASP-referenties geldt dan ook dezelfde licentie (gelijk delen).
