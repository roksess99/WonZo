// PreToolUse: vraagt bevestiging bij GATE 3 (commit en push) en GATE 4 (uitrol), ook voor schrijfwijzen
// die de permissieregels in settings.json missen (`git -C map push`, PowerShell, hostingtools via MCP).
// Uit de agent-kit, met de gates van docs/WERKWIJZE.md. Wat hard geblokkeerd is (secrets, force push,
// push naar main, uitrol) staat in guard.mjs; een blokkade daar wint van een vraag hier.
// Vangnet, geen waterdichte beveiliging: een onbekend deploy-script herkent hij niet.
import { readFileSync } from "node:fs";

let input;
try {
  input = JSON.parse(readFileSync(0, "utf8").replace(/^\uFEFF/, ""));
} catch {
  process.exit(0);
}

const tool = String(input.tool_name ?? "");
const cmd = String(input.tool_input?.command ?? "");

function decide(permissionDecision, permissionDecisionReason) {
  console.log(
    JSON.stringify({
      hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision, permissionDecisionReason },
    }),
  );
  process.exit(0);
}

if (tool.startsWith("mcp__")) {
  if (/hostinger|vercel|netlify/i.test(tool) && /deploy|import|delete|update|create|restore/i.test(tool)) {
    decide("ask", "GATE 4: deze tool wijzigt een hostingomgeving. Akkoord?");
  }
  process.exit(0);
}

// git met optionele globale opties, zoals -C <map> of -c naam=waarde
const GIT = String.raw`\bgit(?:\.exe)?(?:\s+-[cC]\s+(?:"[^"]*"|'[^']*'|\S+)|\s+--?[\w-]+(?:=\S+)?)*\s+`;

const ASK = [
  [new RegExp(GIT + String.raw`commit\b`), "GATE 3: commit. Akkoord?"],
  [new RegExp(GIT + String.raw`push\b`), "GATE 3: push naar remote. Akkoord?"],
  [/\bgh\s+pr\s+merge\b/, "Pull request mergen: dat doet de gebruiker zelf. Akkoord?"],
  [/\b(vercel|netlify)\b[^\n;|&]*(--prod\b|--production\b|\bpromote\b|\brollback\b)/, "GATE 4: uitrol naar productie. Akkoord?"],
  [/\b(npm|pnpm|yarn|bun)\s+(run\s+)?deploy\b/, "GATE 4: uitrolscript. Akkoord?"],
  [/\b(npm|pnpm|yarn|bun)\s+publish\b/, "Pakket publiceren. Akkoord?"],
  [new RegExp(GIT + String.raw`(reset\s+--hard|clean\s+-\w*f\w*|branch\s+-D)\b`), "Dit gooit lokaal werk weg. Akkoord?"],
  [/\b(npm|pnpm|yarn)\s+(run\s+)?(build|db:migrate)\b/, "Dit migreert de database uit de lokale instellingen. De bouw zonder migratie: node .claude/scripts/check.mjs build. Akkoord?"],
];

for (const [pattern, reason] of ASK) if (pattern.test(cmd)) decide("ask", reason);
