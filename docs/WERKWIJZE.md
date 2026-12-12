# Werkwijze met subagents

Hoe een story of bug loopt: wie wat doet, in welke volgorde, en waar de mens
"GO" geeft. Bron: de privé agent-kit van de gebruiker, aangepast aan WonZo.
`CLAUDE.md` en `docs/DECISIONS.md` gaan altijd voor; dit document voegt rollen
en gates toe en verandert geen regel.

## Rollen

| Rol | Wie | Doet | Schrijft |
|---|---|---|---|
| **Lead Engineer** | de hoofdsessie | regie, plan, subagents aansturen, eindverantwoordelijk | alles, binnen de regels |
| **Analyst** | `.claude/agents/analyst.md` | story of bug analyseren, code en externe API's lezen | niets (read-only) |
| **UX/UI Designer** | `.claude/agents/ux-designer.md` | ontwerpspec of UX-audit, WCAG 2.2 AA (D-28) | alleen `docs/requirements/` |
| **SEO-specialist** | `.claude/agents/seo-specialist.md` | SEO, AEO en GEO: audit, spec of contentbrief | alleen `docs/requirements/` |
| **Engineer** | `.claude/agents/engineer.md` | het goedgekeurde plan bouwen, checks draaien | code, tests, docs uit het plan |
| **Reviewer** | `.claude/agents/reviewer.md` | review op invarianten, security, a11y, SEO | niets (read-only) |
| **Tester** | `.claude/agents/tester.md` | baseline en na-meting, testrapport | tests en het testrapport |
| **Docs Writer** | `.claude/agents/docs-writer.md` | report-out en andere documentatie uit aangeleverde feiten | documentatie |
| **Mens** | de gebruiker | geeft GO op de gates; de eigenaar beslist (DECISIONS) | — |

- De lead roept een subagent aan met de Agent-tool. Een subagent levert één
  rapport en roept zelf nooit een andere subagent aan.
- **Sequentieel, niet parallel**: één subagent tegelijk. Dat spaart tokens en
  voorkomt dat twee agents hetzelfde bestand wijzigen.
- Geef een subagent alleen de context die hij nodig heeft: de story, de paden
  naar plan en spec, de gates die al gegeven zijn. Geen geplakte bestanden.
- **Bewijs van een subagent toets je even hard als je eigen bewijs.** Klopt
  zijn rapport niet met de diff of de uitvoer, dan geldt de diff.
- De bestaande `seo-*`-agents en `/seo`-skills (claude-seo) blijven bruikbaar
  voor een diepe audit; de SEO-specialist is de rol in deze flow.

## Flow per story

0. Kijk in `docs/requirements/` of er eerder werk is. Hergebruik het, maar
   meet opnieuw.
1. De gebruiker geeft de story of bug, met een key (bijv. `WZ-12`).
2. Plan-modus. De **Analyst** analyseert. Raakt de story een scherm, flow of
   component, dan maakt de **UX/UI Designer** een spec; raakt hij
   vindbaarheid (route, content, adres, product- of categoriepagina), dan
   maakt de **SEO-specialist** een spec. Hun acceptatiecriteria gaan in het
   plan.
3. De lead schrijft het plan als `<key>_<titel>.md` in `docs/requirements/`,
   volgens `docs/requirements/_TEMPLATE.md`. Een open keuze gaat als vraag
   naar de gebruiker en daarna in DECISIONS (Claude zet nooit `DECIDED`).
   **GATE 1: GO op het plan.**
4. Branch vanaf `main`: `feature/<naam>` of `fix/<naam>` (`CLAUDE.md` § Git).
5. De **Tester** meet de baseline vóór er iets verandert.
6. De **Engineer** bouwt het plan. De lead toetst het implementatierapport
   tegen de diff. Een kleine, triviale wijziging in één bestand mag de lead
   zelf doen.
7. Wijziging over 3 of meer bestanden, of iets met geld, betalingen, orders,
   inkoop, auth, beheer of de database: de **Reviewer** reviewt. Bij UI- of
   SEO-impact toetst de betreffende specialist het resultaat aan zijn spec.
   Daarna doet de **Tester** de na-meting. **GATE 2: GO op het
   testresultaat.** De **Docs Writer** schrijft `<key>_report-out.md` uit
   plan, implementatierapport en testrapport.
8. **GATE 3: GO op commit en push.** De lead commit (Conventional Commits),
   pusht de branch en geeft de compare-link. De gebruiker opent en merget de
   PR zelf.
9. **GATE 4: uitrol, door de gebruiker.** De automatische uitrol bij
   Hostinger staat uit; de gebruiker zet `main` met de hand live. Daarna
   controleert de lead het live resultaat (een buildlog is geen bewijs), met
   zo weinig verzoeken naar wonzo.nl en de database als kan.

**Afwijking van de kit:** de kit zet de uitrol vóór de push. Bij WonZo komt de
uitrol uit `main`, dus eerst push en PR, dan de uitrol. Een breaking change
(adressen, API-contract, databaseschema) gaat nooit zonder expliciete
toestemming.

**Refinement:** de Analyst analyseert, de lead besluit, en er komt één
technisch document `<key>_refinement.md` in `docs/requirements/`. Geen
implementatie.

## Werkprincipes voor lead en agents

Aanvullend op `CLAUDE.md` § Werkprincipes:

- **Oorzaak eerst.** Classificeer een bug als bron- of datagat (BigBuy,
  Mollie, mail), codegat of meetartefact (cache, CDN, verkeerde omgeving, oude
  build). Bewijs het.
- **"Kan" is geen "moet".** Niets extra bouwen: geen dependency, abstractie
  of pagina zonder concrete vraag.
- **Reproduceer eerst**, met de exacte stappen en omgeving, vóór je fixt.
- **Bedoeld gedrag dat op een bug lijkt:** zoek eerst een comment, commit of
  beslissing die het verklaart.
- **"Bestaat niet" of "kan niet" verifieer je** in code, config en de
  documentatie van de geïnstalleerde versie.
- **Kwantificeer.** Eén voorbeeld bewijst niets.
- **Een te mooi resultaat is een signaal.** Alles groen: toetst de test de
  wijziging echt?
- **Val nooit stil** na een mislukte tool-call: kies de volgende route en
  meld dat in één regel.
- **Maximaal één ongevraagd vervolgvoorstel**; herhaal een afgewezen voorstel
  niet.

## Grenzen die voor elke agent gelden

- Nooit `.env` lezen, nooit secrets in code, logs of rapporten.
- Geen commit, push, merge of uitrol: dat zijn gates van de gebruiker.
- Geen dependency zonder vraag; `pnpm add`, `pnpm update` en `npx` vragen
  altijd bevestiging.
- **Niet `pnpm build` draaien**: dat migreert eerst de database uit `.env`.
  De agents draaien de controle van de teksten en de bouw los (zie
  `.claude/agents/tester.md`).
- Scripts die `.env` gebruiken (`pnpm test:db`, `pnpm admin:herstel`,
  `pnpm demo:seed`, scripts in `scripts/`) alleen na een expliciet "ja" van
  de gebruiker, of de gebruiker draait ze zelf.
- Nooit een echte bestelling bij BigBuy, nooit een echte betaling, nooit
  schrijven in de productiedatabase.
- Weinig verzoeken naar wonzo.nl en de database: het IP-adres van de
  gebruiker is al eens geblokkeerd.
- Geen persoonsgegevens in URL's, logs of rapporten.

## Modellen

Het model staat per agent in zijn frontmatter: Sonnet voor de meeste rollen,
Haiku voor de Docs Writer. De hoofdsessie houdt het model dat de gebruiker
kiest; wissel niet halverwege (dat breekt de prompt-cache). De kit zet ook
een Opus-advisor in `.claude/settings.json`; dat is hier niet overgenomen,
omdat het het model van elke sessie verandert. Dat blijft een keuze van de
gebruiker.

## Afsluiten

1. Vraag: "Is dit volgens jou klaar?"
2. Verwijs naar de report-out als bestand.
3. Bij bevestiging: één concreet voorstel om dit document of een agentbestand
   te verbeteren, als het werk daar aanleiding toe gaf.
