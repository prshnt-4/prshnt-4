import { fontFaceCss } from "../font.mjs";
import { wrapSvg, square, text } from "../svg.mjs";
import { delayStyle } from "../animation.mjs";

export async function renderFooter(config, theme) {
  const w = config.layout.fullWidth;
  const h = config.layout.footerHeight;
  const count = 28;
  const size = 14;
  const gap = 6;
  const startX = 28;
  const y = 78;
  const bar = Array.from({ length: count }, (_, i) => {
    const level = i < count - 2 ? 3 : 4;
    return square(startX + i * (size + gap), y, size, theme.squares[level], `class="appear fillbar" style="${delayStyle(i, count, config)}"`);
  }).join("");
  const fontCss = await fontFaceCss("git push origin main Everything up-to-date $");
  const body = `
    ${text(28, 40, "$ git push origin main", { fill: theme.text, size: 16 })}
    <rect x="${startX + 214}" y="26" width="9" height="16" fill="${theme.accent}" class="cursor"/>
    ${bar}
    ${text(28, 128, "Everything up-to-date", { fill: theme.accent, size: 16, extra: `class="appear" style="${delayStyle(20, 28, config)}"` })}
  `;
  return wrapSvg({
    width: w,
    height: h,
    theme,
    fontCss,
    body,
    config,
    title: "git push origin main"
  });
}
