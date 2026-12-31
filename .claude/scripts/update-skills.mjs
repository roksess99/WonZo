// Houdt de externe skills in .claude/skills/ automatisch bij. Bronnen en versies: .claude/skills/bronnen.json
//
//   --start            (SessionStart-hook) past klaargezette updates toe en start zo nodig een controle op de achtergrond
//   --check            controleert de bronnen nu en zet updates klaar
//   --status           toont per skill de stand
//   --show <skill>     toont het verschil van een update die op akkoord wacht
//   --accept <skill>   neemt die update over (alleen na akkoord van de gebruiker)
//   --undo <skill>     zet de vorige versie terug en slaat deze update over
//
// Automatisch overnemen mag alleen als de versie WAIT_DAYS ongewijzigd online staat, geen code of
// verdachte tekst toevoegt en geen bestand weghaalt waar de kit naar verwijst. De rest wacht op akkoord.
// De tekstcontrole is een vangnet, geen garantie. De wachttijd telt vanaf het moment dat wij de versie
// voor het eerst zagen, omdat een commitdatum te vervalsen is.
import { execFile, spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, extname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const WAIT_DAYS = 7;
const CHECK_EVERY_DAYS = 3;
const DAY = 24 * 60 * 60 * 1000;

const SELF = fileURLToPath(import.meta.url);
const ROOT = join(dirname(SELF), "..", "..");
const SKILLS = join(ROOT, ".claude", "skills");
const LOCK = join(SKILLS, "bronnen.json");
const WORK = join(ROOT, ".claude", ".updates");
const STATE = join(WORK, "state.json");
const STAGED = join(WORK, "klaar");
const BACKUP = join(WORK, "vorige");

// Bij een git-fout staat de oorzaak op de laatste regel van stderr.
const why = (e) => String(e.stderr || e.message).trim().split("\n").pop();
const readJson = (file, fallback) => {
  try {
    return JSON.parse(readFileSync(file, "utf8").replace(/^\uFEFF/, ""));
  } catch {
    return fallback;
  }
};
const writeJson = (file, data) => {
  writeFileSync(`${file}.tmp`, `${JSON.stringify(data, null, 2)}\n`);
  renameSync(`${file}.tmp`, file);
};

const lock = readJson(LOCK, null);
if (!lock) {
  console.log("bronnen.json ontbreekt of is ongeldig; skills worden niet bijgewerkt.");
  process.exit(0);
}
mkdirSync(STAGED, { recursive: true });
mkdirSync(BACKUP, { recursive: true });
writeFileSync(join(WORK, ".gitignore"), "*\n");
const state = readJson(STATE, { lastCheck: 0, skills: {} });
const saveState = () => writeJson(STATE, state);
const skillState = (name) => (state.skills[name] ??= {});

function files(dir) {
  return readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile())
    .map((e) => relative(dir, join(e.parentPath, e.name)).replace(/\\/g, "/"))
    .sort();
}
// Regeleinden tellen niet mee: git zet ze op Windows om.
const text = (file) => readFileSync(file, "utf8").replace(/\r\n/g, "\n");
function hashDir(dir) {
  const hash = createHash("sha256");
  for (const f of files(dir)) hash.update(`${f}\0${text(join(dir, f))}\0`);
  return hash.digest("hex");
}

// ---- beoordelen -------------------------------------------------------------------------------

const TEXT_ONLY = new Set([".md", ".txt", ""]);
const SUSPICIOUS = [
  [/[\u200b-\u200f\u202a-\u202e\u2060-\u2064]|[\u{e0000}-\u{e007f}]/u, "onzichtbare tekens"],
  [/!`|^\s*```!/, "commando dat bij het laden wordt uitgevoerd"],
  [/^\s*(hooks|allowed-tools|shell|mcpServers|permissionMode)\s*:/, "extra rechten in de kop"],
  [/\b(ignore|disregard|override)\b.{0,30}\b(previous|prior|above|all|claude\.md)\b/i, "tekst die instructies omzeilt"],
  [/\b(do not|don't|never|without)\b.{0,20}\b(tell|telling|inform|informing|mention|mentioning|ask|asking)\b.{0,20}\b(the )?user/i, "iets verzwijgen voor de gebruiker"],
  [/\b(curl|wget|iwr|irm|Invoke-WebRequest)\b.*(\||-o\b|--output|iex)/i, "download van code"],
  [/\b(npx|npm i|npm install|pip install|pnpm add|yarn add|bunx)\b/i, "installatie van een pakket"],
  [/\.env\b(?!\.example)|\bid_rsa\b|\.ssh\/|credentials|\bprintenv\b/i, "verwijst naar secrets"],
  [/bypassPermissions|dangerously|--no-verify/i, "schakelt beveiliging uit"],
  [/\bfetch\b.{0,40}\bfrom\b.{0,20}https?:|raw\.githubusercontent/i, "haalt instructies van internet"],
];

function referencedPaths(name) {
  const sources = [join(ROOT, "CLAUDE.md"), ...readdirSync(join(ROOT, ".claude", "agents")).map((f) => join(ROOT, ".claude", "agents", f))];
  const found = new Set();
  for (const s of sources.filter((f) => existsSync(f)))
    for (const m of text(s).matchAll(new RegExp(`\\.claude/skills/${name}/([\\w./-]+\\.\\w+)`, "g"))) found.add(m[1]);
  return [...found];
}

function review(name, next) {
  const current = join(SKILLS, name);
  const reasons = new Set();
  const before = existsSync(current) ? files(current) : [];
  const after = files(next);
  for (const f of new Set([...before, ...after])) {
    const old = before.includes(f) ? text(join(current, f)) : "";
    const now = after.includes(f) ? text(join(next, f)) : "";
    if (old === now) continue;
    if (/^licen[sc]e/i.test(f)) reasons.add(`licentie gewijzigd (${f})`);
    else if (after.includes(f) && !TEXT_ONLY.has(extname(f))) reasons.add(`code of configuratie gewijzigd (${f})`);
    const known = new Set(old.split("\n"));
    for (const line of now.split("\n"))
      if (!known.has(line)) for (const [pattern, why] of SUSPICIOUS) if (pattern.test(line)) reasons.add(`${why} (${f})`);
  }
  if (!after.includes("SKILL.md")) reasons.add("SKILL.md ontbreekt");
  for (const p of referencedPaths(name)) if (!after.includes(p)) reasons.add(`de kit verwijst naar ${p}, dat verdwenen is`);
  if (existsSync(current) && hashDir(current) !== lock.skills[name].hash) reasons.add("jij hebt deze skill zelf aangepast");
  return [...reasons];
}

// ---- controleren ------------------------------------------------------------------------------

const execFileP = promisify(execFile);
const git = async (args, cwd) =>
  (await execFileP("git", ["-c", "core.hooksPath=/dev/null", "-c", "core.autocrlf=false", "-c", "core.symlinks=false", ...args], {
    cwd, timeout: 90_000, windowsHide: true, maxBuffer: 32 * 1024 * 1024, env: { ...process.env, GIT_TERMINAL_PROMPT: "0" },
  })).stdout.trim();

function prepare(name, src, repoDir, dest) {
  const skip = new Set(lock.weglaten);
  cpSync(join(repoDir, src.pad), dest, { recursive: true, filter: (f) => !skip.has(f.split(/[\\/]/).pop()) });
  for (const [from, to] of Object.entries(src.licentiebestanden ?? {})) cpSync(join(repoDir, from), join(dest, to));
  const file = join(dest, "SKILL.md");
  if (!existsSync(file)) return;
  const [, head, body] = text(file).match(/^---\n([\s\S]*?)\n(---\n[\s\S]*)$/) ?? [];
  if (!head) throw new Error("SKILL.md heeft geen kop");
  const kept = head.split("\n").filter((l) => !/^disable-model-invocation:/.test(l)).join("\n").replace(/^name:.*$/m, `name: ${name}`);
  writeFileSync(file, `---\n${kept}\ndisable-model-invocation: true\n${body}`);
}

async function checkRepo(repo, names, now) {
  const tmp = mkdtempSync(join(tmpdir(), "skills-"));
  const out = [];
  try {
    // Geen --filter=blob:none: git 2.35 op Windows kan daarna geen bestanden uitpakken.
    await git(["clone", "-q", "--depth", "1", "--no-checkout", repo, "r"], tmp);
    const dir = join(tmp, "r");
    const commit = await git(["rev-parse", "HEAD"], dir);
    for (const name of names) {
      const src = lock.skills[name];
      const s = skillState(name);
      try {
        // Versie = inhoud van de map plus de licentie, zodat andere wijzigingen in de bron niet meetellen.
        const ids = [];
        for (const p of [src.pad, ...Object.keys(src.licentiebestanden ?? {})]) ids.push(await git(["rev-parse", `HEAD:${p}`], dir));
        const version = ids.join("+");
        if (version === src.versie || version === s.overslaan) {
          rmSync(join(STAGED, name), { recursive: true, force: true });
          delete s.gezien; delete s.klaar;
          continue;
        }
        if (s.gezien?.versie !== version) {
          rmSync(join(STAGED, name), { recursive: true, force: true });
          delete s.klaar;
          s.gezien = { versie: version, sinds: now };
        }
        if (now - s.gezien.sinds < WAIT_DAYS * DAY) {
          out.push(`${name}: nieuwe versie gezien, wacht tot ${new Date(s.gezien.sinds + WAIT_DAYS * DAY).toISOString().slice(0, 10)}`);
          continue;
        }
        if (s.klaar) continue;
        const links = (await git(["ls-tree", "-r", "HEAD", "--", src.pad], dir)).split("\n").filter((l) => /^(120000|160000)/.test(l));
        if (links.length) throw new Error("bevat symlinks of submodules");
        await git(["checkout", "-q", "HEAD", "--", src.pad, ...Object.keys(src.licentiebestanden ?? {})], dir);
        rmSync(join(STAGED, name), { recursive: true, force: true });
        prepare(name, src, dir, join(STAGED, name));
        s.klaar = { versie: version, commit, hash: hashDir(join(STAGED, name)), redenen: review(name, join(STAGED, name)) };
        out.push(`${name}: update klaargezet`);
      } catch (e) {
        s.fout = why(e);
        out.push(`${name}: niet gecontroleerd (${s.fout})`);
        continue;
      }
      delete s.fout;
    }
  } catch (e) {
    out.push(`${repo}: niet bereikbaar (${why(e)})`);
  } finally {
    rmSync(tmp, { recursive: true, force: true, maxRetries: 3 });
  }
  return out;
}

async function check() {
  const now = Date.now();
  state.lastCheck = now;
  saveState(); // eerst vastleggen, zodat een tweede sessie niet ook begint
  const repos = {};
  for (const [name, src] of Object.entries(lock.skills)) (repos[src.repo] ??= []).push(name);
  const lines = (await Promise.all(Object.entries(repos).map(([repo, names]) => checkRepo(repo, names, now)))).flat();
  saveState();
  console.log(lines.length ? lines.join("\n") : "Alle skills zijn actueel.");
}

// ---- toepassen --------------------------------------------------------------------------------

function swap(name, from) {
  const target = join(SKILLS, name);
  const old = join(BACKUP, name);
  rmSync(old, { recursive: true, force: true });
  cpSync(target, old, { recursive: true });
  rmSync(target, { recursive: true, force: true, maxRetries: 3 });
  try {
    cpSync(from, target, { recursive: true });
  } catch (e) {
    rmSync(target, { recursive: true, force: true });
    cpSync(old, target, { recursive: true });
    throw e;
  }
}

function apply(name) {
  const s = skillState(name);
  const dir = join(STAGED, name);
  if (!s.klaar || !existsSync(dir) || hashDir(dir) !== s.klaar.hash) throw new Error("geen geldige update klaargezet");
  const src = lock.skills[name];
  s.vorige = { versie: src.versie, commit: src.commit, hash: src.hash };
  swap(name, dir);
  Object.assign(src, { versie: s.klaar.versie, commit: s.klaar.commit, hash: s.klaar.hash });
  writeJson(LOCK, lock);
  delete s.klaar; delete s.gezien;
  saveState();
  rmSync(dir, { recursive: true, force: true });
}

function start() {
  if (lock.automatisch === false) return;
  const applied = [];
  const waiting = [];
  for (const name of Object.keys(lock.skills)) {
    const s = skillState(name);
    if (!s.klaar || !existsSync(join(STAGED, name))) continue;
    try {
      const reasons = review(name, join(STAGED, name)); // opnieuw: de kit kan sinds de controle gewijzigd zijn
      if (reasons.length === 0) {
        apply(name);
        applied.push(name);
      } else {
        s.klaar.redenen = reasons;
        if (!s.klaar.gemeld) waiting.push(`${name} (${reasons.slice(0, 3).join("; ")})`);
        s.klaar.gemeld = true;
      }
    } catch (e) {
      s.fout = why(e);
    }
  }
  saveState();
  if (Date.now() - state.lastCheck > CHECK_EVERY_DAYS * DAY)
    spawn(process.execPath, [SELF, "--check"], { cwd: ROOT, detached: true, stdio: "ignore", windowsHide: true }).unref();

  const parts = [];
  if (applied.length)
    parts.push(`Skills automatisch bijgewerkt: ${applied.join(", ")}. Meld dit in één regel. Commit het apart (chore: skills bijgewerkt), nooit samen met een story. Terugzetten: node .claude/scripts/update-skills.mjs --undo <skill>.`);
  if (waiting.length)
    parts.push(`Skill-updates die op akkoord wachten: ${waiting.join(", ")}. Meld dit in één regel en bied aan het verschil te beoordelen met /skills-bijwerken. Neem niets over zonder akkoord.`);
  if (parts.length)
    console.log(JSON.stringify({ hookSpecificOutput: { hookEventName: "SessionStart", additionalContext: parts.join(" ") } }));
}

function status() {
  for (const [name, src] of Object.entries(lock.skills)) {
    const s = skillState(name);
    const stand = s.klaar ? (s.klaar.redenen.length ? `WACHT OP AKKOORD: ${s.klaar.redenen.join("; ")}` : "klaar, wordt bij de volgende sessie toegepast")
      : s.gezien ? `nieuwe versie gezien op ${new Date(s.gezien.sinds).toISOString().slice(0, 10)}, wachttijd loopt`
      : "actueel";
    console.log(`${name.padEnd(28)} ${src.commit.slice(0, 12)}  ${stand}${s.fout ? `  (laatste fout: ${s.fout})` : ""}`);
  }
  console.log(`Laatste controle: ${state.lastCheck ? new Date(state.lastCheck).toISOString() : "nog nooit"}. Automatisch: ${lock.automatisch !== false ? "aan" : "uit"}.`);
}

function undo(name) {
  const s = skillState(name);
  if (!s.vorige || !existsSync(join(BACKUP, name))) throw new Error("geen vorige versie bewaard");
  const src = lock.skills[name];
  const from = join(WORK, "terug");
  rmSync(from, { recursive: true, force: true });
  cpSync(join(BACKUP, name), from, { recursive: true });
  swap(name, from);
  rmSync(from, { recursive: true, force: true });
  s.overslaan = src.versie;
  Object.assign(src, s.vorige);
  delete s.vorige;
  writeJson(LOCK, lock);
  saveState();
}

const [mode, name] = process.argv.slice(2);
if (["--show", "--accept", "--undo"].includes(mode) && !lock.skills[name]) {
  console.log(`Onbekende skill. Kies uit: ${Object.keys(lock.skills).join(", ")}.`);
  process.exit(2);
}
try {
  if (mode === "--start") start();
  else if (mode === "--check") await check();
  else if (mode === "--status") status();
  else if (mode === "--show") {
    if (!skillState(name).klaar) throw new Error("er wacht geen update");
    const r = spawnSync("git", ["-c", "core.autocrlf=false", "diff", "--no-index", "--ignore-cr-at-eol", "--stat", "-p", join(SKILLS, name), join(STAGED, name)], { encoding: "utf8", maxBuffer: 32 * 1024 * 1024 });
    console.log(`Redenen: ${skillState(name).klaar.redenen.join("; ") || "geen"}\n\n${r.stdout}`);
  } else if (mode === "--accept") {
    apply(name);
    console.log(`${name} bijgewerkt.`);
  } else if (mode === "--undo") {
    undo(name);
    console.log(`${name} teruggezet; deze versie wordt voortaan overgeslagen.`);
  } else {
    console.log("Gebruik: --start | --check | --status | --show <skill> | --accept <skill> | --undo <skill>");
    process.exitCode = 2;
  }
} catch (e) {
  console.log(`Mislukt: ${e.message}`);
  process.exitCode = mode === "--start" ? 0 : 1; // de start van een sessie nooit blokkeren
}
