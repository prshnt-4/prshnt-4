import { fontFaceCss, collectText } from "../font.mjs";
import { wrapSvg, roundedRect, square, text } from "../svg.mjs";
import { delayStyle } from "../animation.mjs";
import { getIcon, iconFill, renderIcon } from "../icons.mjs";

export async function renderStack(config, theme) {
  const w = config.layout.fullWidth;
  const h = config.layout.stackHeight;
  const items = config.primaryStack;
  const cols = 8;
  const pad = 28;
  const tileW = (w - pad * 2 - 12 * 7) / cols;
  const tileH = 148;
  const tiles = items
    .map((item, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const x = pad + col * (tileW + 12);
      const y = 64 + row * (tileH + 14);
      const icon = getIcon(item.slug);
      const fill = icon ? iconFill(icon.hex, theme) : theme.accent;
      const delay = delayStyle(i, items.length, config);
      const deco = Array.from({ length: 8 }, (_, s) =>
        square(x + 10 + (s % 4) * 12, y + tileH - 28, 8, theme.squares[(s % 4) + (s > 3 ? 1 : 0)], "")
      ).join("");
      const iconSvg = icon ? renderIcon(icon, x + tileW / 2 - 14, y + 22, 28, fill) : "";
      return `
        <g class="flip" style="${delay}">
          ${roundedRect(x, y, tileW, tileH, 14, theme.background)}
          ${roundedRect(x, y, tileW, tileH, 14, "none")}
          ${iconSvg}
          ${text(x + tileW / 2, y + 74, item.name, { fill: theme.text, size: 12, anchor: "middle" })}
          ${deco}
        </g>
      `;
    })
    .join("");
  const categories = Object.entries(config.secondarySkills);
  let chipX = pad;
  let chipY = 64 + 2 * (tileH + 14) + 8;
  const chips = [];
  const chipLabels = [];
  for (const [category, skills] of categories) {
    chips.push(text(pad, chipY, category, { fill: theme.muted, size: 11 }));
    chipY += 18;
    chipX = pad;
    for (const skill of skills) {
      const width = Math.max(64, skill.length * 7.4 + 18);
      if (chipX + width > w - pad) {
        chipX = pad;
        chipY += 26;
      }
      chips.push(roundedRect(chipX, chipY - 12, width, 20, 6, theme.background));
      chips.push(text(chipX + width / 2, chipY + 2, skill, { fill: theme.text, size: 10, anchor: "middle" }));
      chipX += width + 8;
      chipLabels.push(skill, category);
    }
    chipY += 28;
  }
  const glyphs = collectText(
    "Technology stack Software Development Artificial Intelligence Engineering and Simulation Embedded Systems and Automation",
    items.map((i) => i.name),
    chipLabels
  );
  const fontCss = await fontFaceCss(glyphs);
  const body = `
    ${text(28, 38, "Technology stack", { fill: theme.text, size: 18, weight: 600 })}
    ${tiles}
    ${chips.join("")}
  `;
  return wrapSvg({
    width: w,
    height: h,
    theme,
    fontCss,
    body,
    config,
    title: "Technology stack"
  });
}
