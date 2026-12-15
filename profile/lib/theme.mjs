export function resolveTheme(config, mode) {
  const palette = config.theme[mode];
  return {
    mode,
    background: palette.background,
    card: palette.card,
    border: palette.border,
    text: palette.text,
    muted: palette.muted,
    squares: palette.squares,
    portrait: palette.portrait,
    radius: config.theme.radius,
    fontFamily: config.theme.fontFamily,
    empty: palette.squares[0],
    dim: palette.squares[1],
    mid: palette.squares[2],
    bright: palette.squares[3],
    accent: palette.squares[4]
  };
}

export function luminance(hex) {
  const raw = hex.replace("#", "");
  const n = raw.length === 3 ? raw.split("").map((c) => c + c).join("") : raw;
  const r = Number.parseInt(n.slice(0, 2), 16) / 255;
  const g = Number.parseInt(n.slice(2, 4), 16) / 255;
  const b = Number.parseInt(n.slice(4, 6), 16) / 255;
  const lin = [r, g, b].map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
}
