import { esc } from "./xml.mjs";
import { motionCss } from "./animation.mjs";

export function roundedRect(x, y, w, h, r, fill, extra = "") {
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${extra}/>`;
}

export function square(x, y, size, fill, extra = "") {
  const r = Math.max(1.1, Number((size * 0.22).toFixed(2)));
  return `<rect x="${Number(x.toFixed(2))}" y="${Number(y.toFixed(2))}" width="${size}" height="${size}" rx="${r}" fill="${fill}" ${extra}/>`;
}

export function wrapLines(value, maxChars) {
  const words = String(value).split(/\s+/).filter(Boolean);
  const lines = [];
  let current = "";
  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (next.length > maxChars && current) {
      lines.push(current);
      current = word;
    } else {
      current = next;
    }
  }
  if (current) {
    lines.push(current);
  }
  return lines;
}

export function text(x, y, value, opts = {}) {
  const fill = opts.fill ?? "#E2E8F0";
  const size = opts.size ?? 14;
  const weight = opts.weight ?? 500;
  const anchor = opts.anchor ?? "start";
  const extra = opts.extra ?? "";
  const family = opts.family ?? "JetBrains Mono";
  return `<text x="${x}" y="${y}" fill="${fill}" font-family="${family}" font-size="${size}" font-weight="${weight}" text-anchor="${anchor}" ${extra}>${esc(value)}</text>`;
}

export function wrapSvg({ width, height, theme, fontCss, extraCss = "", body, config, title = "GitHub profile card" }) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img">
  <title>${esc(title)}</title>
  <defs>
    <clipPath id="cardClip">
      <rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="${theme.radius}"/>
    </clipPath>
    <linearGradient id="sheen" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="${theme.accent}" stop-opacity="0"/>
      <stop offset="0.5" stop-color="${theme.accent}" stop-opacity="0.55"/>
      <stop offset="1" stop-color="${theme.accent}" stop-opacity="0"/>
    </linearGradient>
    <style>
${fontCss}
${motionCss(config)}
${extraCss}
    </style>
  </defs>
  <rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="${theme.radius}" fill="${theme.card}" stroke="${theme.border}" stroke-width="1"/>
  <g clip-path="url(#cardClip)">
    ${body}
  </g>
</svg>
`;
}
