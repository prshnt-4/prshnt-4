import { fontFaceCss, collectText } from "../font.mjs";
import { wrapSvg, square, text } from "../svg.mjs";
import { delayStyle } from "../animation.mjs";
import { logTower } from "../metrics.mjs";

function metricValue(github, key) {
  if (key === "commits") {
    return { value: github.lastYear.commits, period: github.lastYear.label ?? "Last 12 months", scope: "Commit contributions" };
  }
  if (key === "prs") {
    return { value: github.lastYear.pullRequests, period: github.lastYear.label ?? "Last 12 months", scope: "Pull request contributions" };
  }
  if (key === "issues") {
    return { value: github.lastYear.issues, period: github.lastYear.label ?? "Last 12 months", scope: "Issue contributions" };
  }
  if (key === "stars") {
    return { value: github.lifetime.stars, period: github.lifetime.label ?? "Lifetime", scope: "Stars on public repositories" };
  }
  return { value: github.lifetime.publicRepos, period: github.lifetime.label ?? "Lifetime", scope: "Public repositories" };
}

export async function renderStats(config, theme, github) {
  const w = config.layout.halfWidth;
  const h = config.layout.statsHeight;
  const keys = ["commits", "prs", "issues", "stars", "repos"];
  const labels = ["Commits", "Pull requests", "Issues", "Stars", "Public repos"];
  const metrics = keys.map((key, i) => ({ key, label: labels[i], ...metricValue(github, key) }));
  const known = metrics.map((m) => (m.value == null ? 0 : m.value));
  const maxValue = Math.max(1, ...known);
  const sample = Boolean(github.sample);
  const unavailable = !github.available;
  const towers = metrics
    .map((metric, i) => {
      const x = 36 + i * 118;
      const value = metric.value;
      const display = value == null ? "—" : String(value);
      const blocks = value == null ? 1 : logTower(value, maxValue, 9);
      const stack = [];
      for (let b = 0; b < blocks; b += 1) {
        const level = Math.min(4, 1 + Math.floor((b / Math.max(blocks - 1, 1)) * 3));
        const y = 300 - b * 18;
        stack.push(
          square(
            x + 18,
            y,
            14,
            value == null ? theme.empty : theme.squares[level],
            `class="drop" style="${delayStyle(i * 9 + b, 45, config)}"`
          )
        );
      }
      return `
        ${text(x + 25, 86, display, { fill: theme.text, size: 18, anchor: "middle" })}
        ${stack.join("")}
        ${text(x + 25, 338, metric.label, { fill: theme.muted, size: 10, anchor: "middle" })}
      `;
    })
    .join("");
  const note = unavailable
    ? "GitHub statistics unavailable"
    : sample
      ? "Sample data — not live GitHub statistics"
      : github.source === "graphql"
        ? "Commits, PRs and issues: last 12 months. Stars and repos: lifetime public totals."
        : github.reason ?? "Public REST totals only. Last-year commits, PRs and issues unavailable.";
  const glyphs = collectText("GitHub statistics Commits Pull requests Issues Stars Public repos", note, "0123456789—");
  const fontCss = await fontFaceCss(glyphs);
  const body = `
    ${text(24, 36, "GitHub statistics", { fill: theme.text, size: 16, weight: 600 })}
    ${towers}
    ${text(24, h - 18, note, { fill: theme.muted, size: 9 })}
  `;
  return wrapSvg({
    width: w,
    height: h,
    theme,
    fontCss,
    body,
    config,
    title: "GitHub statistics"
  });
}
