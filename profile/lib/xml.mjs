export function esc(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

export function cssEsc(value) {
  return String(value).replaceAll("\\", "\\\\").replaceAll("*/", "*\\/");
}
