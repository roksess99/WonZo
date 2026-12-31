# Werkwijze met subagents

Hoe een story of bug loopt: wie wat doet, in welke volgorde, en waar de mens
"GO" geeft. Bron: de privé agent-kit van de gebruiker, aangepast aan WonZo.
`CLAUDE.md` en `docs/DECISIONS.md` gaan altijd voor; dit document voegt rollen
en gates toe en verandert geen regel. Bijgewerkt naar de nieuwe versie van de
kit op 2026-12-31; wat bewust anders is, staat onderaan.

## Rollen

| Rol | Wie | Doet | Schrijft |
|---|---|---|---|
| **Lead Engineer** | de hoofdsessie | regie, plan, subagents aansturen, eindverantwoordelijk | alles, binnen de regels |
| **Analyst** | `.claude/agents/analyst.md` | story of bug analyseren, code en externe API's lezen | niets (read-only) |
| **UX/UI Designer** | `.claude/agents/ux-designer.md` | ontwerpspec of UX-audit, WCAG 2.2 AA (D-28) | alleen `docs/requirements/` |
| **SEO-specialist** | `.claude/agents/seo-specialist.md` | SEO, AEO en GEO: audit, spec of contentbrief | alleen `docs/requirements/` |
| **Engineer** | `.claude/agents/engineer.md` | het goedgekeurde plan bouwen, checks draaien | code, tests, docs uit het plan |
| **Reviewer** | `.claude/agents/reviewer.md` | review op invarianten, security, a11y, SEO; toetst bij zwaar ook het plan | niets (read-only) |
| **Tester** | `.claude/agents/tester.md` | baseline en na-meting, testrapport | tests en het testrapport |
| **Docs Writer** | `.claude/agents/docs-writer.md` | report-out en andere documentatie uit aangeleverde feiten | documentatie |
| **Mens** | de gebruiker | geeft GO op de gates; de eigenaar beslist (DECISIONS) | — |

- De lead roept een subagent aan met de Agent-tool. Een subagent levert één
  rapport en roept zelf nooit een andere subagent aan.
- **Sequentieel, niet parallel**: één subagent tegelijk. Dat spaart tokens en
  voorkomt dat twee agents hetzelfde bestand wijzigen.
- Een subagent ziet het gesprek niet. Geef doel, criteria, paden naar plan en
  spec, wat al vaststaat en de grenzen mee (`.claude/skills/opdracht/SKILL.md`
  § Doorgeven aan een agent). Geen geplakte bestanden.
- **Bewijs van een subagent toets je even hard als je eigen bewijs.** Klopt
  zijn rapport niet met de diff of de uitvoer, dan geldt de diff.
- De bestaande `seo-*`-agents en `/seo`-skills (claude-seo) blijven bruikbaar
  voor een diepe audit; de SEO-specialist is de rol in deze flow.

## Van prompt naar opdracht

Een nieuwe opdracht zet de lead eerst om naar een briefing met de skill
`opdracht`; een hook (`.claude/hooks/prompt-briefing.mjs`) herinnert daaraan.
Bij normaal en zwaar toont de lead de briefing vóór de eerste wijziging. Bij
klein gaat hij direct aan het werk en noemt hij zijn aannames in het
eindbericht. Een vraag of kort vervolg handelt hij direct af.

## Routes

Kies de lichtste route die het risico dekt en noem hem. Blijkt het werk
groter, schaal dan op en meld dat.

| Route | Wanneer | Aanpak |
|---|---|---|
| **Klein** | 1-2 bestanden, omkeerbaar, geen risicogebied | Lead doet het zelf, controleert en meldt kort. Bij 2 bestanden een plan van een paar regels in het gesprek; geen plandocument, geen GATE 1 of 2 |
| **Normaal** | nieuwe pagina, component of flow; 3 of meer bestanden | Plan, GATE 1, Engineer, Reviewer, Tester, GATE 2 |
| **Zwaar** | een risicogebied, of een breaking change | Als normaal, plus planreview door de Reviewer en een baseline door de Tester |

**Risicogebied** = geld (prijzen, korting, verzendkosten, btw, facturen),
betalingen, orders, retouren, inkoop, auth en beheer, opslag of doorgifte van
persoonsgegevens, databaseschema, en bestaande adressen. Dat is nooit klein,
ook niet bij één regel code. GATE 3 en 4 gelden op **elke** route.

## Flow per story

1. **Eerder werk:** kijk in `docs/requirements/`. Hergebruik het, maar meet
   opnieuw. De story heeft een key (bijv. `WZ-12`).
2. **Analyse:** de **Analyst** analyseert. Kent de lead de code al uit deze
   sessie, dan mag dit overgeslagen worden.
3. **Specs, alleen als het geraakt wordt:** een scherm, flow of component →
   **UX/UI Designer**; vindbaarheid (route, content, adres, product- of
   categoriepagina) → **SEO-specialist**. Hun criteria gaan in het plan.
4. **Plan:** de lead schrijft `<key>_<titel>.md` in `docs/requirements/`,
   volgens `docs/requirements/_TEMPLATE.md`, met de criteria uit de briefing.
   Een open keuze gaat als vraag naar de gebruiker en daarna in DECISIONS
   (Claude zet nooit `DECIDED`).
5. **Planreview (zwaar):** de **Reviewer** toetst het plan; blokkerende punten
   worden verwerkt.
6. **GATE 1: GO op het plan**, voorgelegd in hoogstens 10 regels met het pad.
7. **Branch** vanaf `main`: `feature/<naam>` of `fix/<naam>` (`CLAUDE.md` § Git).
8. **Baseline:** bij zwaar meet de **Tester** het huidige gedrag. Bij normaal
   volstaat `node .claude/scripts/check.mjs`.
9. **Bouwen:** de **Engineer** voert het plan uit. De lead toetst het
   implementatierapport tegen de diff.
10. **Review:** de **Reviewer** reviewt de diff. Blokkerende punten gaan terug
    naar de Engineer. Na twee rondes zonder resultaat zoekt de lead zelf de
    oorzaak. Bij UI- of SEO-impact toetst de betreffende specialist het
    resultaat aan zijn spec.
11. **Na-meting:** de **Tester** meet en schrijft het testrapport.
    **GATE 2: GO op het testresultaat**, voorgelegd per criterium. De **Docs
    Writer** schrijft `<key>_report-out.md` uit plan, implementatierapport en
    testrapport.
12. **GATE 3: GO op commit en push.** De lead commit (Conventional Commits),
    pusht de branch en geeft de compare-link. De gebruiker opent en merget de
    PR zelf.
13. **GATE 4: uitrol, door de gebruiker.** De automatische uitrol bij
    Hostinger staat uit; de gebruiker zet `main` met de hand live. Daarna
    controleert de lead het live resultaat (een buildlog is geen bewijs), met
    zo weinig verzoeken naar wonzo.nl en de database als kan.

Een GO geldt alleen voor de gate die op dat moment voorligt.

## Zelfstandig werken

- Werk tussen de gates door zonder tussentijds om bevestiging te vragen. Stop
  alleen voor een gate, een blokkerende vraag of iets onomkeerbaars.
- **Lus:** wijzig, draai `node .claude/scripts/check.mjs` (timeout 600000),
  lees de fout, herstel, herhaal. Losse stappen kan ook, bijvoorbeeld
  `node .claude/scripts/check.mjs lint typecheck`. Faalt dezelfde aanpak twee
  keer, zoek dan eerst de oorzaak en kies een andere route.
- `ONTBREEKT` in de uitvoer betekent niet gecontroleerd. Het is geen groen.
- **Klaar** betekent: elk criterium uit de briefing is aantoonbaar gehaald. Kon
  iets niet gecontroleerd worden, zeg dat dan.
- **Sessie overdragen:** zet vóór `/compact` of een nieuwe sessie in het
  plandocument de status per stap, open punten, genomen besluiten en de
  eerstvolgende actie.

## Skills

De vakskills staan in `.claude/skills/`. Elk agentbestand heeft een tabel met
wanneer die agent welke skill leest; noem ze dus niet opnieuw in de opdracht.
Doet de lead op route klein zelf het werk, dan gebruikt hij de tabel in
`.claude/agents/engineer.md`, of die in `.claude/agents/ux-designer.md` bij
vormgeving. De skills zijn algemeen: de regels van WonZo gaan altijd voor.

Ze werken zichzelf bij bij de start van een sessie, met een wachttijd en een
controle; wat niet vanzelf mag, wacht op akkoord via `/skills-bijwerken`.
Herkomst, licenties, terugzetten en uitzetten: `.claude/skills/BRONNEN.md`.
Een bijgewerkte skill wordt apart gecommit, nooit samen met een story.

Een breaking change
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

- **Hoofdsessie en Reviewer op Opus**: daar vallen de beslissingen. De overige
  rollen op Sonnet, de Docs Writer op Haiku. Het model van een agent staat in
  zijn frontmatter, dat van de hoofdsessie in `.claude/settings.json`.
- **Tweede mening:** vraag de Reviewer ook om een planreview als dezelfde fout
  twee keer terugkomt.
- Wissel niet halverwege van hoofdmodel (`/model`): dat breekt de prompt-cache.

## Afsluiten

1. Meld per criterium of het gehaald is en hoe dat is gecontroleerd. Noem open
   punten.
2. Bij normaal en zwaar: verwijs naar de report-out als bestand en vraag "Is
   dit volgens jou klaar?"
3. Bij bevestiging: één concreet voorstel om dit document of een agentbestand
   te verbeteren, als het werk daar aanleiding toe gaf.

## Afwijkingen van de kit

| Kit | WonZo | Waarom |
|---|---|---|
| Uitrol (GATE 3) vóór push (GATE 4) | eerst commit en push, dan uitrol | de uitrol komt uit `main` |
| Branch vanaf `develop` | vanaf `main` | er is geen `develop` |
| De documenten project-context, conventions en procedures, en de skill `project-start` | niet overgenomen | die feiten staan al in `CLAUDE.md`, `.claude/rules/`, DECISIONS en dit document; elk feit op één plek |
| Een redelijke aanname bij twijfel | alleen voor details van de uitvoering | `CLAUDE.md` § Werkprincipes: niet gokken |
| `check.mjs` draait het bouwscript | bouwt zonder migratie, en draait ook de teksten en de validator | `pnpm build` migreert de database |
| `gate-guard.mjs` blokkeert `.env` | doet `guard.mjs` al | één plek per regel |
| Stripe-skill | niet genoemd | de betaaldienst is Mollie (D-05) |
