import { fontFaceCss, collectText } from "../font.mjs";
import { wrapSvg, square, text } from "../svg.mjs";
import { delayStyle } from "../animation.mjs";
import { computeStreaks, addDays, todayUTC } from "../metrics.mjs";

function intensity(count, theme) {
  if (count <= 0) {
    return theme.squares[0];
  }
  if (count === 1) {
    return theme.squares[1];
  }
  if (count <= 3) {
    return theme.squares[2];
  }
  if (count <= 6) {
    return theme.squares[3];
  }
  return theme.squares[4];
}

function weeksFromDays(filled) {
  if (!filled.length) {
    return [];
  }
  const start = filled[0].date;
  const [y, m, d] = start.split("-").map(Number);
  const weekday = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  const padded = [];
  for (let i = 0; i < weekday; i += 1) {
    padded.push({ date: addDays(start, i - weekday), count: 0, pad: true });
  }
  padded.push(...filled.map((day) => ({ ...day, pad: false })));
  const weeks = [];
  for (let i = 0; i < padded.length; i += 7) {
    weeks.push(padded.slice(i, i + 7));
  }
  return weeks.slice(-53);
}

export async function renderStreak(config, theme, github) {
  const w = config.layout.fullWidth;
  const h = config.layout.streakHeight;
  const calendar = github.calendar ?? [];
  const hasCal = calendar.length > 0 && !github.sample;
  const { longest, current, filled } = hasCal
    ? computeStreaks(calendar, todayUTC())
    : { longest: { length: 0, start: null, end: null }, current: { length: 0, start: null, end: null }, filled: [] };
  const weeks = weeksFromDays(filled);
  const size = 12;
  const gap = 3;
  const originX = 28;
  const originY = 92;
  const inLongest = new Set();
  if (longest.start && longest.end) {
    for (let d = longest.start; d <= longest.end; d = addDays(d, 1)) {
      inLongest.add(d);
    }
  }
  const squares = [];
  let streakIndex = 0;
  weeks.forEach((week, wi) => {
    week.forEach((day, di) => {
      const x = originX + wi * (size + gap);
      const y = originY + di * (size + gap);
      const fill = day.pad ? theme.empty : intensity(day.count, theme);
      const isStreak = !day.pad && inLongest.has(day.date) && day.count > 0;
      const extra = isStreak
        ? `class="appear" style="${delayStyle(streakIndex++, Math.max(longest.length, 1), config)};stroke:${theme.accent};stroke-width:1"`
        : `class="appear" style="${delayStyle(wi, 53, config, 2.4)}"`;
      squares.push(square(x, y, size, fill, extra));
    });
  });
  const total = hasCal ? filled.reduce((acc, d) => acc + d.count, 0) : null;
  const fmt = (iso) => iso ?? "—";
  const stats = [
    ["Total contributions", total == null ? "—" : String(total)],
    ["Current streak", String(current.length)],
    ["Longest streak", String(longest.length)],
    ["Longest start", fmt(longest.start)],
    ["Longest end", fmt(longest.end)]
  ];
  const statSvg = stats
    .map((pair, i) => {
      const x = 28 + i * 248;
      return `${text(x, 48, pair[0], { fill: theme.muted, size: 11 })}${text(x, 70, pair[1], { fill: theme.text, size: 16, weight: 600 })}`;
    })
    .join("");
  const note = !github.available
    ? "Contribution calendar unavailable"
    : !hasCal
      ? github.reason ?? "Contribution calendar requires GITHUB_TOKEN GraphQL access"
      : "Most recent year. Intensity maps to contributions per day. Streaks use UTC calendar dates.";
  const glyphs = collectText(
    "Contribution graph Total contributions Current streak Longest streak Longest start Longest end",
    note,
    stats.flat(),
    "0123456789-"
  );
  const fontCss = await fontFaceCss(glyphs);
  const body = `
    ${text(28, 28, "Contribution graph and streak", { fill: theme.text, size: 16, weight: 600 })}
    ${statSvg}
    ${squares.join("")}
    ${text(28, h - 18, note, { fill: theme.muted, size: 9 })}
  `;
  return wrapSvg({
    width: w,
    height: h,
    theme,
    fontCss,
    body,
    config,
    title: "GitHub contribution graph and streak"
  });
}
