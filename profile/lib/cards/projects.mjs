import { fontFaceCss, collectText } from "../font.mjs";
import { wrapSvg, roundedRect, square, text, wrapLines } from "../svg.mjs";
import { delayStyle } from "../animation.mjs";

function repoRecord(github, name) {
  return (github.repos ?? []).find((r) => r.name === name) ?? null;
}

export async function renderProjectsHeading(config, theme) {
  const w = config.layout.fullWidth;
  const h = config.layout.projectsHeadingHeight;
  const deco = Array.from({ length: 24 }, (_, i) =>
    square(28 + i * 16, 28, 12, theme.squares[(i % 5)], `class="appear" style="${delayStyle(i, 24, config)}"`)
  ).join("");
  const fontCss = await fontFaceCss("Featured projects");
  const body = `
    ${deco}
    ${text(640, 44, "Featured projects", { fill: theme.text, size: 18, anchor: "middle", weight: 600 })}
  `;
  return wrapSvg({
    width: w,
    height: h,
    theme,
    fontCss,
    body,
    config,
    title: "Featured projects"
  });
}

export async function renderProject(config, theme, github, project, index) {
  const w = config.layout.halfWidth;
  const h = config.layout.projectHeight;
  const repo = project.repo ? repoRecord(github, project.repo) : null;
  const language = repo?.language ?? "Not on GitHub yet";
  const color = repo?.languageColor ?? theme.bright;
  const deco = Array.from({ length: 12 }, (_, i) =>
    square(w - 28 - (i % 6) * 14, 20 + Math.floor(i / 6) * 14, 10, theme.squares[(i + index) % 5], `class="appear" style="${delayStyle(i, 12, config)}"`)
  ).join("");
  const tags = project.tags
    .map((tag, i) => {
      const x = 24 + (i % 4) * 148;
      const y = 188 + Math.floor(i / 4) * 26;
      return `${roundedRect(x, y - 14, 136, 22, 6, theme.background)}${text(x + 68, y + 2, tag, { fill: theme.text, size: 11, anchor: "middle" })}`;
    })
    .join("");
  const glyphs = collectText(project.name, project.description, language, project.tags, "Main language");
  const fontCss = await fontFaceCss(glyphs);
  const body = `
    ${text(24, 42, project.name, { fill: theme.text, size: 18, weight: 600 })}
    ${wrapLines(project.description, 52)
      .slice(0, 3)
      .map((line, i) => text(24, 72 + i * 18, line, { fill: theme.muted, size: 12 }))
      .join("")}
    ${square(24, 132, 12, color, "")}
    ${text(44, 142, `Main language  ${language}`, { fill: theme.text, size: 12 })}
    ${tags}
    ${deco}
  `;
  return wrapSvg({
    width: w,
    height: h,
    theme,
    fontCss,
    body,
    config,
    title: project.name
  });
}

export function projectHref(github, project) {
  if (!project.repo) {
    return null;
  }
  const repo = repoRecord(github, project.repo);
  return repo?.url ?? null;
}
