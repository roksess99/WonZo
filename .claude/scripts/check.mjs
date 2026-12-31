// Draait lint, typecheck, test, messages, validate en build, en toont alleen een samenvatting plus de
// staart van fouten. Uit de agent-kit, aangepast aan WonZo: `pnpm build` migreert eerst de database uit de
// lokale instellingen, dus de bouw draait hier los, zonder migratie.
// Volledige logs staan in .claude/.checks/. Zo kost een controle weinig tokens.
//
//   node .claude/scripts/check.mjs                  alles
//   node .claude/scripts/check.mjs lint typecheck   alleen deze stappen
//
// Exitcode: 0 = alles wat draaide is groen, 1 = minstens één fout, 2 = kon niet draaien.
import { spawn, spawnSync } from "node:child_process";
import { closeSync, existsSync, mkdirSync, openSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const STEPS = ["lint", "typecheck", "test", "messages", "validate", "build"];
// Nooit het build-script uit package.json: dat migreert de database.
const COMMANDS = { messages: "pnpm run check:messages", build: "pnpm exec next build --webpack" };
// Alleen voor de bouw. In de tests zou dit adres de controle op de herkomst van een verzoek laten falen.
const STEP_ENV = { build: { NEXT_PUBLIC_SITE_URL: "https://wonzo.nl" } };
const TAIL = 40;
const TIMEOUT_MS = 8 * 60 * 1000;

if (!existsSync("package.json")) {
  console.log("Geen package.json in deze map. Draai dit vanuit de projectroot.");
  process.exit(2);
}
const wanted = process.argv.slice(2);
const unknown = wanted.filter((s) => !STEPS.includes(s));
if (unknown.length) {
  console.log(`Onbekende stap: ${unknown.join(", ")}. Kies uit: ${STEPS.join(", ")}.`);
  process.exit(2);
}

const scripts = JSON.parse(readFileSync("package.json", "utf8").replace(/^\uFEFF/, "")).scripts ?? {};

const logDir = join(".claude", ".checks");
mkdirSync(logDir, { recursive: true });
writeFileSync(join(logDir, ".gitignore"), "*\n");

function commandFor(step) {
  if (COMMANDS[step]) return COMMANDS[step];
  return scripts[step] ? `pnpm run ${step}` : null;
}

function run(command, logFile, extraEnv) {
  return new Promise((resolve) => {
    const fd = openSync(logFile, "w");
    const started = Date.now();
    // CI=1 voorkomt dat vitest of jest in watch-modus blijft hangen.
    const child = spawn(command, { shell: true, stdio: ["ignore", fd, fd], env: { ...process.env, CI: "1", ...extraEnv } });
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      if (process.platform === "win32") spawnSync("taskkill", ["/PID", String(child.pid), "/T", "/F"]);
      else child.kill("SIGKILL");
    }, TIMEOUT_MS);
    child.on("close", (code) => {
      clearTimeout(timer);
      closeSync(fd);
      resolve({ ok: code === 0 && !timedOut, code, timedOut, seconds: Math.round((Date.now() - started) / 1000) });
    });
  });
}

async function check(step) {
  const command = commandFor(step);
  if (!command) {
    return { step, missing: true, text: `ONTBREEKT  ${step}: geen script in package.json, dus NIET gecontroleerd` };
  }
  const logFile = join(logDir, `${step}.log`);
  const result = await run(command, logFile, STEP_ENV[step]);
  if (result.ok) return { step, ok: true, text: `OK         ${step} (${result.seconds}s)` };
  const reason = result.timedOut ? "timeout" : `exit ${result.code}`;
  // eslint-disable-next-line no-control-regex
  const lines = readFileSync(logFile, "utf8").replace(/\u001b\[[0-9;]*m/g, "").trimEnd().split(/\r?\n/);
  const tail = lines.slice(-TAIL).map((l) => `    ${l}`).join("\n");
  return { step, ok: false, text: `FOUT       ${step} (${reason}, ${result.seconds}s), log: ${logFile}\n${tail}` };
}

// Alles behalve build is onafhankelijk en draait tegelijk. build komt daarna, omdat
// `next build` bestanden in .next/types herschrijft die typecheck meeleest.
const steps = STEPS.filter((s) => !wanted.length || wanted.includes(s));
const results = await Promise.all(steps.filter((s) => s !== "build").map(check));
if (steps.includes("build")) results.push(await check("build"));

for (const r of results) console.log(r.text);
const ran = results.filter((r) => !r.missing);
process.exit(ran.some((r) => !r.ok) ? 1 : ran.length ? 0 : 2);
