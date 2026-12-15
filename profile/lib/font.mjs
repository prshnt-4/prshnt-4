import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import subsetFont from "subset-font";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const fontPath = path.join(root, "profile/fonts/JetBrainsMono-Regular.ttf");
const cache = new Map();
let sourceFont;

async function loadFont() {
  if (!sourceFont) {
    sourceFont = await readFile(fontPath);
  }
  return sourceFont;
}

export async function fontFaceCss(textBlob, family = "JetBrains Mono") {
  const unique = [...new Set(String(textBlob).replaceAll("\n", ""))].sort().join("");
  const key = `${family}:${unique}`;
  if (cache.has(key)) {
    return cache.get(key);
  }
  const font = await loadFont();
  const glyphs = unique.length > 0 ? unique : "A";
  const subset = await subsetFont(font, glyphs, { targetFormat: "woff2" });
  const b64 = Buffer.from(subset).toString("base64");
  const css = `@font-face{font-family:'${family}';font-style:normal;font-weight:400;font-display:swap;src:url(data:font/woff2;base64,${b64}) format('woff2');}`;
  cache.set(key, css);
  return css;
}

export function collectText(...parts) {
  return parts.flat(Infinity).filter(Boolean).join("");
}
