import { fontFaceCss, collectText } from "../font.mjs";
import { wrapSvg, square, text, wrapLines } from "../svg.mjs";
import { commitHash } from "../metrics.mjs";
import { delayStyle } from "../animation.mjs";
import { esc } from "../xml.mjs";

export async function renderAbout(config, theme) {
  const w = config.layout.fullWidth;
  const h = config.layout.aboutHeight;
  const entries = [
    ...config.currentWork.map((item) => ({ ...item, current: true })),
    ...config.experience.map((item) => ({ ...item, current: false }))
  ];
  const lineX = 54;
  const startY = 92;
  const rowH = 48;
  const nodes = entries
    .map((entry, i) => {
      const y = startY + i * rowH;
      const hash = commitHash(entry.title + entry.message);
      const head = i === 0 ? " HEAD -> main" : "";
      const delay = delayStyle(i, entries.length, config);
      const node = square(lineX - 6, y - 6, 12, i === 0 ? theme.accent : theme.bright, `class="appear" style="${delay}"`);
      const hashText = text(80, y + 4, hash, { fill: theme.bright, size: 13, extra: `class="appear" style="${delay}"` });
      const summary = wrapLines(`${entry.title}: ${entry.message}${head}`, 78)[0];
      const msg = text(148, y + 4, summary, {
        fill: theme.text,
        size: 13,
        extra: `class="appear" style="${delay}"`
      });
      return `${node}${hashText}${msg}`;
    })
    .join("");
  const lineH = (entries.length - 1) * rowH;
  const branch = `<path class="draw" d="M${lineX} ${startY} L${lineX} ${startY + lineH}" fill="none" stroke="${theme.mid}" stroke-width="2" stroke-linecap="round"/>`;
  const prompt = text(28, 38, "git log --graph --decorate --oneline", { fill: theme.muted, size: 13 });
  const aboutLines = config.about
    .map((line, i) =>
      text(28, startY + entries.length * rowH + 28 + i * 22, line, {
        fill: theme.muted,
        size: 12,
        extra: `class="appear" style="${delayStyle(i, 3, config)}"`
      })
    )
    .join("");
  const glyphs = collectText(
    "git log --graph --decorate --oneline HEAD -> main",
    config.about,
    entries.map((e) => `${e.title}${e.message}`),
    entries.map((e) => commitHash(e.title + e.message))
  );
  const fontCss = await fontFaceCss(glyphs);
  const deco = Array.from({ length: 18 }, (_, i) =>
    square(w - 28 - (i % 6) * 14, 22 + Math.floor(i / 6) * 14, 10, theme.squares[(i % 4) + 1], `class="appear" style="${delayStyle(i, 18, config)}"`)
  ).join("");
  const body = `${prompt}${branch}${nodes}${aboutLines}${deco}`;
  return wrapSvg({
    width: w,
    height: h,
    theme,
    fontCss,
    body,
    config,
    title: `About ${config.fullName}`
  });
}

export { esc };
