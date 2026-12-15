import { fontFaceCss, collectText } from "../font.mjs";
import { wrapSvg, square, text } from "../svg.mjs";
import { delayStyle } from "../animation.mjs";
import { socialIcon, iconFill, renderIcon } from "../icons.mjs";

const LABELS = {
  github: "GitHub",
  linkedin: "LinkedIn",
  instagram: "Instagram",
  email: "Email",
  portfolio: "Portfolio"
};

export function configuredSocial(config) {
  return Object.entries(config.social)
    .map(([key, value]) => ({ key, href: String(value ?? "").trim() }))
    .filter((item) => item.href.length > 0)
    .map((item) => ({
      ...item,
      href: item.key === "email" && !item.href.startsWith("mailto:") ? `mailto:${item.href}` : item.href,
      label: LABELS[item.key] ?? item.key
    }));
}

export async function renderSocial(config, theme, item, index) {
  const w = config.layout.socialWidth;
  const h = config.layout.socialHeight;
  const icon = socialIcon(item.key);
  const fill = icon ? iconFill(icon.hex, theme) : theme.accent;
  const deco = Array.from({ length: 5 }, (_, i) =>
    square(w - 22 - i * 14, 16, 10, theme.squares[i], `class="appear" style="${delayStyle(i + index, 8, config)}"`)
  ).join("");
  const fontCss = await fontFaceCss(collectText(item.label, "connect"));
  const body = `
    ${icon ? renderIcon(icon, 22, 26, 28, fill) : ""}
    ${text(62, 48, item.label, { fill: theme.text, size: 16, weight: 600 })}
    ${deco}
  `;
  return wrapSvg({
    width: w,
    height: h,
    theme,
    fontCss,
    body,
    config,
    title: item.label
  });
}
