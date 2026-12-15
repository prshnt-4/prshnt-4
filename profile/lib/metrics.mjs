export function addDays(iso, n) {
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() + n);
  return dt.toISOString().slice(0, 10);
}

export function todayUTC(now = new Date()) {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()))
    .toISOString()
    .slice(0, 10);
}

export function fillCalendar(days) {
  if (!days.length) {
    return [];
  }
  const map = new Map(days.map((d) => [d.date, d.count]));
  const sorted = [...days].map((d) => d.date).sort();
  const start = sorted[0];
  const end = sorted[sorted.length - 1];
  const filled = [];
  for (let cursor = start; cursor <= end; cursor = addDays(cursor, 1)) {
    filled.push({ date: cursor, count: map.get(cursor) ?? 0 });
  }
  return filled;
}

export function computeStreaks(days, today = todayUTC()) {
  const filled = fillCalendar(days);
  const byDate = new Map(filled.map((d) => [d.date, d.count]));
  let longest = { length: 0, start: null, end: null };
  let run = 0;
  let runStart = null;
  for (const day of filled) {
    if (day.count > 0) {
      if (run === 0) {
        runStart = day.date;
      }
      run += 1;
      if (run > longest.length) {
        longest = { length: run, start: runStart, end: day.date };
      }
    } else {
      run = 0;
      runStart = null;
    }
  }
  let cursor = today;
  if ((byDate.get(cursor) ?? 0) === 0) {
    cursor = addDays(cursor, -1);
  }
  let current = { length: 0, start: null, end: null };
  if ((byDate.get(cursor) ?? 0) > 0) {
    const end = cursor;
    let length = 0;
    let start = cursor;
    while ((byDate.get(cursor) ?? 0) > 0) {
      length += 1;
      start = cursor;
      cursor = addDays(cursor, -1);
    }
    current = { length, start, end };
  }
  return { longest, current, filled };
}

export function allocateSquares(entries, total = 100) {
  const usable = entries.filter((e) => e.bytes > 0);
  if (!usable.length) {
    return {
      cells: Array.from({ length: total }, () => ({ name: "No language data", color: null })),
      legend: [{ name: "No language data", percent: 100, squares: total, color: null }]
    };
  }
  const sum = usable.reduce((acc, e) => acc + e.bytes, 0);
  const rows = usable.map((e, index) => {
    const exact = (e.bytes / sum) * total;
    return {
      ...e,
      index,
      exact,
      n: Math.floor(exact),
      frac: exact - Math.floor(exact)
    };
  });
  let used = rows.reduce((acc, r) => acc + r.n, 0);
  let remain = total - used;
  rows.sort((a, b) => b.frac - a.frac || b.bytes - a.bytes || a.name.localeCompare(b.name));
  for (let i = 0; i < remain; i += 1) {
    rows[i].n += 1;
  }
  rows.sort((a, b) => b.bytes - a.bytes || a.name.localeCompare(b.name));
  const cells = [];
  const legend = rows
    .filter((r) => r.n > 0)
    .map((r) => {
      for (let i = 0; i < r.n; i += 1) {
        cells.push({ name: r.name, color: r.color });
      }
      return {
        name: r.name,
        percent: Number(((r.n / total) * 100).toFixed(0)),
        squares: r.n,
        color: r.color
      };
    });
  while (cells.length < total) {
    cells.push({ name: "Other", color: "#64748B" });
  }
  return { cells: cells.slice(0, total), legend };
}

export function logTower(value, maxValue, maxBlocks) {
  const v = Math.max(0, Number(value) || 0);
  const m = Math.max(1, Number(maxValue) || 1);
  if (v <= 0) {
    return 1;
  }
  const ratio = Math.log(v + 1) / Math.log(m + 1);
  return Math.max(1, Math.round(1 + ratio * (maxBlocks - 1)));
}

export function commitHash(text) {
  let h = 0x811c9dc5;
  for (const ch of String(text)) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, "0").slice(0, 7);
}
