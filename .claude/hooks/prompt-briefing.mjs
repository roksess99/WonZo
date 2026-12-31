// UserPromptSubmit: koppelt een ruwe prompt aan het opdracht-protocol.
// Een hook kan de prompt niet herschrijven, alleen context toevoegen. Het omzetten
// zelf doet Claude, volgens .claude/skills/opdracht/SKILL.md.
import { readFileSync } from "node:fs";

let prompt = "";
try {
  prompt = String(JSON.parse(readFileSync(0, "utf8").replace(/^\uFEFF/, "")).prompt ?? "").trim();
} catch {
  process.exit(0); // nooit het werk van de gebruiker blokkeren door een hookfout
}

const GO = /^(go|akkoord|ga door|doe maar|goedgekeurd)[\s.!]*$/i;

let context = "";
if (GO.test(prompt)) {
  context =
    "Dit is een akkoord op alleen de laatst gestelde vraag of gate. Het geldt niet voor latere gates. " +
    "Staat er geen vraag of gate open, vraag dan waarvoor het akkoord is.";
} else if (prompt.length >= 25 && !/^[/!#]/.test(prompt)) {
  context =
    "Bepaal eerst wat dit bericht is. Vraag of kort vervolg op lopend werk: handel het direct af. " +
    "Nieuwe opdracht (bouwen, wijzigen, fixen, ontwerpen, onderzoeken): laad eerst de skill `opdracht`, " +
    "zet de tekst om naar een briefing, en werk van daaruit. " +
    "De letterlijke tekst van de gebruiker blijft leidend; voeg geen eisen toe die er niet in staan.";
}

if (context) {
  console.log(
    JSON.stringify({ hookSpecificOutput: { hookEventName: "UserPromptSubmit", additionalContext: context } }),
  );
}
