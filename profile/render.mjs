import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { resolveTheme } from "./lib/theme.mjs";
import { portraitGrid, resolveAvatarPath } from "./lib/avatar.mjs";
import { renderHeader } from "./lib/cards/header.mjs";
import { renderAbout } from "./lib/cards/about.mjs";
import { renderStack } from "./lib/cards/stack.mjs";
import { renderStats } from "./lib/cards/stats.mjs";
import { renderLanguages } from "./lib/cards/languages.mjs";
import { renderStreak } from "./lib/cards/streak.mjs";
import { renderProjectsHeading, renderProject, projectHref } from "./lib/cards/projects.mjs";
import { configuredSocial, renderSocial } from "./lib/cards/social.mjs";
import { renderFooter } from "./lib/cards/footer.mjs";
import { esc } from "./lib/xml.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const cardsDir = path.join(root, "profile/cards");
const configPath = path.join(root, "profile/config.json");
const dataPath = path.join(root, "profile/data/github.json");

function picture(dark, light, alt, width) {
  return `<picture>
  <source media="(prefers-color-scheme: dark)" srcset="${dark}">
  <img src="${light}" alt="${esc(alt)}" width="${width}" />
</picture>`;
}

function linkedPicture(href, dark, light, alt, width) {
  const inner = picture(dark, light, alt, width);
  if (!href) {
    return inner;
  }
  return `<a href="${esc(href)}">${inner}</a>`;
}

function githubOrEmpty(config) {
  return {
    fetchedAt: null,
    username: config.githubUsername,
    source: "unavailable",
    sample: false,
    available: false,
    reason: "profile/data/github.json is missing. Run npm run fetch.",
    user: { login: config.githubUsername, name: config.fullName, followers: 0, publicRepos: 0 },
    lifetime: { label: "Lifetime public account totals", publicRepos: null, stars: null, followers: null, pullRequests: null, issues: null },
    lastYear: { label: "Last 12 months", commits: null, pullRequests: null, issues: null, totalContributions: null },
    languages: [],
    repos: [],
    calendar: []
  };
}

async function writeCard(name, contents) {
  const file = path.join(cardsDir, name);
  await writeFile(file, contents.endsWith("\n") ? contents : `${contents}\n`);
  return file;
}

function readmeMarkdown(config, github, social) {
  const projects = config.featuredProjects;
  const projectBlocks = [];
  for (let i = 0; i < projects.length; i += 2) {
    const left = projects[i];
    const right = projects[i + 1];
    const leftHref = projectHref(github, left);
    const rightHref = right ? projectHref(github, right) : null;
    const n = i + 1;
    const m = i + 2;
    projectBlocks.push(`<p align="center">
  ${linkedPicture(leftHref, `profile/cards/project-${n}-dark.svg`, `profile/cards/project-${n}-light.svg`, left.name, "49%")}
  ${right ? linkedPicture(rightHref, `profile/cards/project-${m}-dark.svg`, `profile/cards/project-${m}-light.svg`, right.name, "49%") : ""}
</p>`);
  }
  const socialBlock =
    social.length === 0
      ? ""
      : `<p align="center">
  ${social
    .map((item) =>
      linkedPicture(item.href, `profile/cards/social-${item.key}-dark.svg`, `profile/cards/social-${item.key}-light.svg`, item.label, "23%")
    )
    .join("\n  ")}
</p>`;
  return `<div align="center">
${picture("profile/cards/header-dark.svg", "profile/cards/header-light.svg", `${config.fullName} — ${config.role}`, "100%")}
</div>

<p align="center">
${picture("profile/cards/about-dark.svg", "profile/cards/about-light.svg", `About ${config.fullName}`, "100%")}
</p>

<p align="center">
${picture("profile/cards/stack-dark.svg", "profile/cards/stack-light.svg", "Technology stack", "100%")}
</p>

<p align="center">
  ${picture("profile/cards/stats-dark.svg", "profile/cards/stats-light.svg", "GitHub statistics", "49%")}
  ${picture("profile/cards/languages-dark.svg", "profile/cards/languages-light.svg", "Repository language distribution", "49%")}
</p>

<p align="center">
${picture("profile/cards/streak-dark.svg", "profile/cards/streak-light.svg", "GitHub contribution graph and streak", "100%")}
</p>

<p align="center">
${picture("profile/cards/projects-heading-dark.svg", "profile/cards/projects-heading-light.svg", "Featured projects", "100%")}
</p>

${projectBlocks.join("\n\n")}

${socialBlock}

<p align="center">
${picture("profile/cards/footer-dark.svg", "profile/cards/footer-light.svg", "git push origin main — Everything up-to-date", "100%")}
</p>
`;
}

function previewHtml(config, github, social) {
  const projectImgs = config.featuredProjects
    .map((project, i) => {
      const n = i + 1;
      const href = projectHref(github, project);
      const img = `<object class="half card" data-dark="cards/project-${n}-dark.svg" data-light="cards/project-${n}-light.svg" type="image/svg+xml" aria-label="${esc(project.name)}"></object>`;
      return href ? `<a href="${esc(href)}">${img}</a>` : img;
    })
    .join("\n      ");
  const socialImgs = social
    .map(
      (item) =>
        `<a href="${esc(item.href)}"><object class="social card" data-dark="cards/social-${item.key}-dark.svg" data-light="cards/social-${item.key}-light.svg" type="image/svg+xml" aria-label="${esc(item.label)}"></object></a>`
    )
    .join("\n      ");
  return `<!DOCTYPE html>
<html lang="en" data-theme="dark">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(config.fullName)} profile preview</title>
  <style>
    :root { --bg:#080F1C; --text:#E2E8F0; }
    html[data-theme="light"] { --bg:#F8FAFC; --text:#0F172A; }
    html[data-reduce="on"] * { animation: none !important; }
    body { margin:0; background:var(--bg); color:var(--text); font-family:"JetBrains Mono", ui-monospace, monospace; }
    .bar { position:sticky; top:0; display:flex; gap:12px; align-items:center; padding:12px 20px; background:rgba(8,15,28,.92); }
    html[data-theme="light"] .bar { background:rgba(248,250,252,.92); }
    button { font: inherit; padding:6px 10px; border-radius:8px; border:1px solid #1E3048; background:transparent; color:inherit; cursor:pointer; }
    .frame { width:min(1280px, 100%); margin:24px auto; padding:0 12px 48px; }
    .row { display:flex; flex-wrap:wrap; gap:12px; justify-content:space-between; }
    object.card { width:100%; height:auto; display:block; margin:12px 0; }
    object.half { width:calc(50% - 6px); }
    object.social { width:calc(25% - 9px); }
    a { display:contents; }
    @media (max-width: 820px) { object.half, object.social { width:100%; } }
  </style>
</head>
<body>
  <div class="bar">
    <strong>Profile preview</strong>
    <button id="dark" type="button">Dark</button>
    <button id="light" type="button">Light</button>
    <button id="motion" type="button">Reduced motion</button>
  </div>
  <div class="frame">
    <object class="card" data-dark="cards/header-dark.svg" data-light="cards/header-light.svg" type="image/svg+xml" aria-label="${esc(config.fullName)} header"></object>
    <object class="card" data-dark="cards/about-dark.svg" data-light="cards/about-light.svg" type="image/svg+xml" aria-label="About"></object>
    <object class="card" data-dark="cards/stack-dark.svg" data-light="cards/stack-light.svg" type="image/svg+xml" aria-label="Technology stack"></object>
    <div class="row">
      <object class="half card" data-dark="cards/stats-dark.svg" data-light="cards/stats-light.svg" type="image/svg+xml" aria-label="GitHub statistics"></object>
      <object class="half card" data-dark="cards/languages-dark.svg" data-light="cards/languages-light.svg" type="image/svg+xml" aria-label="Languages"></object>
    </div>
    <object class="card" data-dark="cards/streak-dark.svg" data-light="cards/streak-light.svg" type="image/svg+xml" aria-label="Contribution graph"></object>
    <object class="card" data-dark="cards/projects-heading-dark.svg" data-light="cards/projects-heading-light.svg" type="image/svg+xml" aria-label="Featured projects"></object>
    <div class="row">
      ${projectImgs}
    </div>
    <div class="row">
      ${socialImgs}
    </div>
    <object class="card" data-dark="cards/footer-dark.svg" data-light="cards/footer-light.svg" type="image/svg+xml" aria-label="Footer"></object>
  </div>
  <script>
    const root = document.documentElement;
    function injectMotion(obj) {
      const reduce = root.getAttribute("data-reduce") === "on";
      const doc = obj.contentDocument;
      if (!doc) return;
      let style = doc.getElementById("preview-motion");
      if (!style) {
        style = doc.createElementNS("http://www.w3.org/2000/svg", "style");
        style.id = "preview-motion";
        doc.documentElement.appendChild(style);
      }
      style.textContent = reduce
        ? "*{animation:none!important} .appear,.drop,.flip,.pulse,.fillbar,.morph{opacity:1!important;transform:none!important;fill:var(--to, currentColor)!important} .draw{stroke-dashoffset:0!important}"
        : "";
    }
    function apply() {
      const theme = root.getAttribute("data-theme") || "dark";
      document.querySelectorAll("object.card").forEach((obj) => {
        const next = theme === "dark" ? obj.dataset.dark : obj.dataset.light;
        obj.onload = () => {
          const svg = obj.contentDocument && obj.contentDocument.documentElement;
          if (svg && svg.viewBox && svg.viewBox.baseVal && svg.viewBox.baseVal.width) {
            const box = svg.viewBox.baseVal;
            obj.style.height = String((obj.clientWidth * box.height) / box.width) + "px";
          }
          injectMotion(obj);
        };
        if (obj.getAttribute("data") !== next) {
          obj.setAttribute("data", next);
        } else {
          obj.onload();
        }
      });
    }
    document.getElementById("dark").onclick = () => { root.setAttribute("data-theme", "dark"); apply(); };
    document.getElementById("light").onclick = () => { root.setAttribute("data-theme", "light"); apply(); };
    document.getElementById("motion").onclick = () => {
      root.setAttribute("data-reduce", root.getAttribute("data-reduce") === "on" ? "off" : "on");
      apply();
    };
    apply();
  </script>
</body>
</html>
`;
}

async function main() {
  const config = JSON.parse(await readFile(configPath, "utf8"));
  let github;
  try {
    github = JSON.parse(await readFile(dataPath, "utf8"));
  } catch {
    github = githubOrEmpty(config);
  }
  await mkdir(cardsDir, { recursive: true });
  const social = configuredSocial(config);
  for (const mode of ["dark", "light"]) {
    const theme = resolveTheme(config, mode);
    const portrait = await portraitGrid(resolveAvatarPath(root, config), config.avatar.grid, theme.portrait);
    await writeCard(`header-${mode}.svg`, await renderHeader(config, theme, portrait));
    await writeCard(`about-${mode}.svg`, await renderAbout(config, theme));
    await writeCard(`stack-${mode}.svg`, await renderStack(config, theme));
    await writeCard(`stats-${mode}.svg`, await renderStats(config, theme, github));
    await writeCard(`languages-${mode}.svg`, await renderLanguages(config, theme, github));
    await writeCard(`streak-${mode}.svg`, await renderStreak(config, theme, github));
    await writeCard(`projects-heading-${mode}.svg`, await renderProjectsHeading(config, theme));
    for (let i = 0; i < config.featuredProjects.length; i += 1) {
      const project = config.featuredProjects[i];
      await writeCard(`project-${i + 1}-${mode}.svg`, await renderProject(config, theme, github, project, i));
    }
    for (const item of social) {
      await writeCard(`social-${item.key}-${mode}.svg`, await renderSocial(config, theme, item, 0));
    }
    await writeCard(`footer-${mode}.svg`, await renderFooter(config, theme));
  }
  await writeFile(path.join(root, "README.md"), readmeMarkdown(config, github, social));
  await writeFile(path.join(root, "profile/preview.html"), previewHtml(config, github, social));
  console.log("Rendered profile cards, README.md and profile/preview.html");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
