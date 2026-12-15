import { access } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

function dist(a, b) {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

function sampleCorners(data, width, height, channels) {
  const idx = (x, y) => (y * width + x) * channels;
  const pts = [
    [0, 0],
    [width - 1, 0],
    [0, height - 1],
    [width - 1, height - 1],
    [2, 2],
    [width - 3, 2]
  ];
  const acc = [0, 0, 0];
  for (const [x, y] of pts) {
    const i = idx(x, y);
    acc[0] += data[i];
    acc[1] += data[i + 1];
    acc[2] += data[i + 2];
  }
  return acc.map((v) => v / pts.length);
}

export async function portraitGrid(avatarPath, grid, shades) {
  try {
    await access(avatarPath);
  } catch {
    return placeholderGrid(grid, shades);
  }
  const { data, info } = await sharp(avatarPath)
    .rotate()
    .resize(grid, grid, { fit: "cover", position: "attention" })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const bg = sampleCorners(data, info.width, info.height, info.channels);
  const cells = [];
  const lumas = [];
  for (let y = 0; y < grid; y += 1) {
    for (let x = 0; x < grid; x += 1) {
      const i = (y * info.width + x) * info.channels;
      const rgb = [data[i], data[i + 1], data[i + 2]];
      const luma = (0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2]) / 255;
      const empty = dist(rgb, bg) < 28;
      lumas.push({ x, y, luma, empty });
    }
  }
  const filled = lumas.filter((c) => !c.empty).map((c) => c.luma);
  const min = Math.min(...filled, 0);
  const max = Math.max(...filled, 1);
  for (const cell of lumas) {
    if (cell.empty) {
      cells.push({ x: cell.x, y: cell.y, level: 0, fill: shades[0] });
      continue;
    }
    const t = max === min ? 0.5 : (cell.luma - min) / (max - min);
    const inverted = 1 - t;
    const level = Math.min(6, Math.max(1, 1 + Math.round(inverted * 5)));
    cells.push({ x: cell.x, y: cell.y, level, fill: shades[level] });
  }
  return { cells, missing: false };
}

export function placeholderGrid(grid, shades) {
  const cells = [];
  for (let y = 0; y < grid; y += 1) {
    for (let x = 0; x < grid; x += 1) {
      const cx = grid / 2;
      const cy = grid / 2 - 2;
      const dx = x - cx;
      const dy = y - cy;
      const face = dx * dx + dy * dy < 110;
      const empty = x < 3 || x > grid - 4 || y < 2;
      let level = 0;
      if (!empty && face) {
        level = y > cy + 6 ? 2 : 4;
        if (Math.abs(dx) > 8 && dy > -2 && dy < 8) {
          level = 3;
        }
        if (Math.abs(dx) < 3 && dy > 2 && dy < 6) {
          level = 5;
        }
      } else if (!empty) {
        level = 1;
      }
      cells.push({ x, y, level, fill: shades[level], missing: true });
    }
  }
  return { cells, missing: true };
}

export function resolveAvatarPath(root, config) {
  return path.resolve(root, config.avatar.path);
}
