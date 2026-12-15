import { fontFaceCss, collectText } from "../font.mjs";
import { wrapSvg, square, text } from "../svg.mjs";
import { nameGrid } from "../pixel-font.mjs";
import { mulberry32, seedFrom } from "../rng.mjs";
import { delayStyle } from "../animation.mjs";

export async function renderHeader(config, theme, portrait) {
  const w = config.layout.fullWidth;
  const h = config.layout.headerHeight;
  const grid = config.avatar.grid;
  const leftPad = 28;
  const topPad = 28;
  const availH = h - topPad * 2;
  const gap = 1;
  const size = Number(((availH - gap * (grid - 1)) / grid).toFixed(2));
  const portraitW = size * grid + gap * (grid - 1);
  const cells = portrait.cells
    .map((cell) => {
      const x = leftPad + cell.x * (size + gap);
      const y = topPad + cell.y * (size + gap);
      const extra = `class="appear" style="${delayStyle(cell.y * grid + cell.x, grid * grid, config)}"`;
      return square(x, y, size, cell.fill, extra);
    })
    .join("");
  const cols = nameGrid(config.headerName);
  const rand = mulberry32(seedFrom(`${config.githubUsername}:${theme.mode}:header`));
  const nameSize = 12;
  const nameGap = 3;
  const nameW = cols.length * (nameSize + nameGap) - nameGap;
  const nameH = 7 * (nameSize + nameGap) - nameGap;
  const nameX = leftPad + portraitW + 56;
  const nameY = 86;
  const nameSquares = [];
  let idx = 0;
  for (let c = 0; c < cols.length; c += 1) {
    for (let r = 0; r < 7; r += 1) {
      const on = cols[c][r];
      const x = nameX + c * (nameSize + nameGap);
      const y = nameY + r * (nameSize + nameGap);
      const fromLevel = 1 + Math.floor(rand() * 4);
      const from = theme.squares[fromLevel];
      const to = on ? theme.accent : theme.empty;
      const colDelay = (c / Math.max(cols.length - 1, 1)) * config.animation.build * 0.75;
      nameSquares.push(
        `<rect x="${x}" y="${y}" width="${nameSize}" height="${nameSize}" rx="2.6" class="morph" style="--from:${from};--to:${to};animation-delay:${colDelay.toFixed(3)}s" fill="${to}"/>`
      );
      idx += 1;
    }
  }
  const extraCss = `
    .morph { animation: morph ${config.animation.duration}s ease-in-out infinite; }
    @keyframes morph {
      0% { fill: var(--from); }
      18% { fill: var(--to); }
      78% { fill: var(--to); }
      90% { fill: var(--from); }
      100% { fill: var(--from); }
    }
  `;
  const sweep = `<rect class="sweep" x="${nameX - 8}" y="${nameY - 8}" width="36" height="${nameH + 16}" fill="url(#sheen)"/>`;
  const subtitleY = nameY + nameH + 42;
  const label = portrait.missing ? "Add profile/avatar.jpg to replace this placeholder" : "";
  const glyphs = collectText(
    config.headerName,
    config.role,
    "IIT Roorkee | Energy Engineering",
    config.location,
    label
  );
  const fontCss = await fontFaceCss(glyphs);
  const body = `
    ${cells}
    ${nameSquares.join("")}
    ${sweep}
    ${text(nameX, subtitleY, config.role, { fill: theme.text, size: 18, weight: 600 })}
    ${text(nameX, subtitleY + 28, "IIT Roorkee | Energy Engineering", { fill: theme.muted, size: 14 })}
    ${text(nameX, subtitleY + 52, config.location, { fill: theme.muted, size: 14 })}
    ${label ? text(leftPad, h - 18, label, { fill: theme.muted, size: 10 }) : ""}
  `;
  return wrapSvg({
    width: w,
    height: h,
    theme,
    fontCss,
    extraCss,
    body,
    config,
    title: `${config.fullName} profile header`
  });
}
