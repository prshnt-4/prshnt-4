import { fontFaceCss, collectText } from "../font.mjs";
import { wrapSvg, square, text } from "../svg.mjs";
import { delayStyle } from "../animation.mjs";
import { allocateSquares } from "../metrics.mjs";

const FALLBACK = ["#2196F3", "#22D3EE", "#38BDF8", "#0284C7", "#7DD3FC", "#60A5FA", "#818CF8", "#34D399"];

export async function renderLanguages(config, theme, github) {
  const w = config.layout.halfWidth;
  const h = config.layout.languagesHeight;
  const { cells, legend } = allocateSquares(github.languages ?? [], 100);
  const size = 18;
  const gap = 4;
  const gridX = 24;
  const gridY = 62;
  const palette = new Map();
  let p = 0;
  for (const cell of cells) {
    if (!palette.has(cell.name)) {
      palette.set(cell.name, cell.color || FALLBACK[p % FALLBACK.length]);
      p += 1;
    }
  }
  const grid = cells
    .map((cell, i) => {
      const col = i % 10;
      const row = Math.floor(i / 10);
      const x = gridX + col * (size + gap);
      const y = gridY + row * (size + gap);
      const fill = cell.color || palette.get(cell.name) || theme.dim;
      return square(x, y, size, fill, `class="appear" style="${delayStyle(i, 100, config)}"`);
    })
    .join("");
  const legendX = 270;
  const legendSvg = legend
    .slice(0, 8)
    .map((item, i) => {
      const y = 78 + i * 32;
      const fill = item.color || palette.get(item.name) || theme.dim;
      return `${square(legendX, y - 12, 12, fill, "")}${text(legendX + 20, y - 1, `${item.name}  ${item.percent}%`, { fill: theme.text, size: 12 })}`;
    })
    .join("");
  const note = !github.available
    ? "Language bytes unavailable"
    : github.sample
      ? "Sample language mix — not live GitHub data"
      : "Public repository language bytes. Each square is 1% after largest-remainder rounding.";
  const glyphs = collectText(
    "Language distribution",
    note,
    legend.map((l) => `${l.name}${l.percent}%`),
    "No language data"
  );
  const fontCss = await fontFaceCss(glyphs);
  const body = `
    ${text(24, 36, "Language distribution", { fill: theme.text, size: 16, weight: 600 })}
    ${grid}
    ${legendSvg}
    ${text(24, h - 18, note, { fill: theme.muted, size: 9 })}
  `;
  return wrapSvg({
    width: w,
    height: h,
    theme,
    fontCss,
    body,
    config,
    title: "Repository language distribution"
  });
}
