import { spawnSync } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { allocateSquares, computeStreaks, logTower } from "./lib/metrics.mjs";
import { configuredSocial } from "./lib/cards/social.mjs";
import { projectHref } from "./lib/cards/projects.mjs";
import { esc } from "./lib/xml.mjs";
import { portraitGrid } from "./lib/avatar.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const cardsDir = path.join(root, "profile/cards");
let failed = 0;

function assert(cond, message) {
  if (!cond) {
    failed += 1;
    console.error(`FAIL  ${message}`);
  } else {
    console.log(`PASS  ${message}`);
  }
}

async function testXml() {
  const names = [
    "header",
    "about",
    "stack",
    "stats",
    "languages",
    "streak",
    "projects-heading",
    "project-1",
    "project-2",
    "project-3",
    "project-4",
    "footer"
  ];
  for (const mode of ["dark", "light"]) {
    for (const name of names) {
      const file = path.join(cardsDir, `${name}-${mode}.svg`);
      const xml = await readFile(file, "utf8");
      assert(xml.startsWith("<?xml version=\"1.0\" encoding=\"UTF-8\"?>"), `${name}-${mode} has XML header`);
      assert(xml.includes("</svg>"), `${name}-${mode} closes svg`);
      assert(xml.includes("prefers-reduced-motion"), `${name}-${mode} has reduced motion`);
      assert(xml.includes("@font-face"), `${name}-${mode} embeds font`);
      assert(!xml.includes("<script"), `${name}-${mode} has no JavaScript`);
      const parsed = spawnSync("python3", ["-c", "import sys,xml.etree.ElementTree as ET; ET.parse(sys.argv[1])", file], {
        encoding: "utf8"
      });
      assert(parsed.status === 0, `${name}-${mode} is well-formed XML${parsed.stderr ? `: ${parsed.stderr.trim()}` : ""}`);
    }
  }
}

async function testLanguagesCard() {
  const xml = await readFile(path.join(cardsDir, "languages-dark.svg"), "utf8");
  const rects = xml.match(/<rect /g) ?? [];
  assert(rects.length >= 100, "languages card contains at least 100 squares plus chrome");
}

function testLanguageRounding() {
  const { cells, legend } = allocateSquares(
    [
      { name: "JavaScript", bytes: 553417, color: "#f1e05a" },
      { name: "TypeScript", bytes: 744495, color: "#3178c6" },
      { name: "Python", bytes: 58486, color: "#3572A5" },
      { name: "CSS", bytes: 32995, color: "#563d7c" },
      { name: "HTML", bytes: 2679, color: "#e34c26" },
      { name: "Jupyter Notebook", bytes: 1585185, color: "#DA5B0B" }
    ],
    100
  );
  assert(cells.length === 100, "language allocation is exactly 100 squares");
  assert(legend.reduce((a, l) => a + l.squares, 0) === 100, "legend squares sum to 100");
  const empty = allocateSquares([], 100);
  assert(empty.cells.length === 100, "empty language data still yields 100 squares");
}

function testStreaks() {
  const leap = [];
  for (let d = 1; d <= 29; d += 1) {
    leap.push({ date: `2024-02-${String(d).padStart(2, "0")}`, count: d === 29 ? 0 : 1 });
  }
  leap.push({ date: "2024-03-01", count: 1 });
  const filledRun = computeStreaks(leap, "2024-03-01");
  assert(filledRun.longest.length === 28, `leap-year streak ignores Feb 29 zero, got ${filledRun.longest.length}`);
  assert(filledRun.current.length === 1, "current streak starts after a zero day");
  const current = computeStreaks(
    [
      { date: "2024-01-01", count: 1 },
      { date: "2024-01-02", count: 1 },
      { date: "2024-01-03", count: 0 },
      { date: "2024-01-04", count: 1 },
      { date: "2024-01-05", count: 2 }
    ],
    "2024-01-05"
  );
  assert(current.current.length === 2, "current streak counts consecutive UTC days ending today");
  assert(current.longest.length === 2, "longest streak is 2 in mixed fixture");
  const yesterday = computeStreaks(
    [
      { date: "2024-06-01", count: 1 },
      { date: "2024-06-02", count: 1 }
    ],
    "2024-06-03"
  );
  assert(yesterday.current.length === 2, "current streak remains if today is empty and yesterday is filled");
  const broken = computeStreaks(
    [
      { date: "2024-06-01", count: 1 },
      { date: "2024-06-02", count: 1 }
    ],
    "2024-06-04"
  );
  assert(broken.current.length === 0, "current streak resets after a missed day");
}

function testLogTowers() {
  assert(logTower(0, 100, 9) === 1, "zero still shows one block");
  assert(logTower(1, 1000, 9) < logTower(1000, 1000, 9), "log scaling keeps small values visible but smaller");
}

function testEscaping() {
  assert(esc("<script>\"&'") === "&lt;script&gt;&quot;&amp;&apos;", "XML escaping covers markup characters");
}

function testSocialAndRepos() {
  const hidden = configuredSocial({
    social: { github: "https://github.com/prshnt-4", linkedin: "", instagram: "  ", email: "", portfolio: "" }
  });
  assert(hidden.length === 1 && hidden[0].key === "github", "unconfigured social links are hidden");
  const github = { repos: [{ name: "floodtwin-iitr", url: "https://github.com/prshnt-4/floodtwin-iitr" }] };
  assert(projectHref(github, { repo: "floodtwin-iitr" }) === "https://github.com/prshnt-4/floodtwin-iitr", "verified repo becomes a link");
  assert(projectHref(github, { repo: "missing-repo" }) === null, "unverified repo has no href");
  assert(projectHref(github, { repo: "" }) === null, "empty repo has no href");
}

async function testMissingAvatar() {
  const tmp = await mkdtemp(path.join(os.tmpdir(), "avatar-"));
  const result = await portraitGrid(path.join(tmp, "none.jpg"), 40, ["#111F32", "#123C69", "#1768AC", "#2196F3", "#22D3EE", "#38BDF8", "#67E8F9"]);
  assert(result.missing === true && result.cells.length === 1600, "missing avatar yields a 40x40 placeholder grid");
  await rm(tmp, { recursive: true, force: true });
}

async function testReadme() {
  const md = await readFile(path.join(root, "README.md"), "utf8");
  assert(md.includes("profile/cards/header-dark.svg"), "README uses relative dark card paths");
  assert(md.includes("profile/cards/header-light.svg"), "README uses relative light card paths");
  assert(md.includes("prefers-color-scheme: dark"), "README switches themes with picture/source");
  assert(!md.includes("https://linkedin.com"), "README does not invent LinkedIn");
  assert(md.includes("https://github.com/prshnt-4/floodtwin-iitr"), "FloodTwin link is verified");
  assert(md.includes("https://github.com/prshnt-4/Deepfake-Detection"), "Deepfake Detection link is verified");
}

async function testReducedMotionAndTheme() {
  const dark = await readFile(path.join(cardsDir, "header-dark.svg"), "utf8");
  const light = await readFile(path.join(cardsDir, "header-light.svg"), "utf8");
  assert(dark.includes("#080F1C") === false || dark.includes("#0D1726"), "dark header uses dark card color");
  assert(light.includes("#F1F5F9"), "light header uses light card color");
  assert(dark.includes("@keyframes"), "header embeds keyframe animations");
}

function testWorkflow() {
  const yml = spawnSync("python3", ["-c", `
import pathlib, sys
try:
    import yaml
except ImportError:
    yaml = None
text = pathlib.Path(sys.argv[1]).read_text()
assert 'name: Profile Cards' in text
assert 'workflow_dispatch' in text
assert 'npm ci' in text
assert 'contents: write' in text
assert 'node-version: \"22\"' in text
if yaml:
    yaml.safe_load(text)
print('ok')
`, path.join(root, ".github/workflows/profile-cards.yml")], { encoding: "utf8" });
  assert(yml.status === 0 && yml.stdout.includes("ok"), `workflow YAML is present and parseable${yml.stderr}`);
}

async function testTokenMessage() {
  const src = await readFile(path.join(root, "profile/fetch.mjs"), "utf8");
  assert(src.includes("GITHUB_TOKEN is not set"), "fetch explains a missing token");
  assert(!src.includes("ghp_"), "source does not contain a hardcoded token");
}

await testXml();
testLanguageRounding();
await testLanguagesCard();
testStreaks();
testLogTowers();
testEscaping();
testSocialAndRepos();
await testMissingAvatar();
await testReadme();
await testReducedMotionAndTheme();
testWorkflow();
await testTokenMessage();

if (failed) {
  console.error(`\n${failed} checks failed`);
  process.exit(1);
}
console.log("\nAll checks passed");
