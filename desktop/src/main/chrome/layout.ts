/** Grid layout for tiling several Chrome windows over the screen's work area. Pure for tests. */
export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Smallest windows we will create — below this Flow's UI stops being usable. */
export const MIN_TILE = { width: 480, height: 360 };

export function tileLayout(count: number, area: Rect, gap = 8): Rect[] {
  if (count <= 0) return [];
  // Prefer a grid that keeps tiles closest to the 16:10 shape of a browser window.
  let best = { cols: 1, rows: count, score: Infinity };
  for (let cols = 1; cols <= count; cols++) {
    const rows = Math.ceil(count / cols);
    const w = (area.width - gap * (cols + 1)) / cols;
    const h = (area.height - gap * (rows + 1)) / rows;
    if (w <= 0 || h <= 0) continue;
    const aspect = w / h;
    const score = Math.abs(Math.log(aspect / 1.6)) + (rows * cols - count) * 0.05;
    if (score < best.score) best = { cols, rows, score };
  }
  const { cols, rows } = best;
  const w = Math.max(MIN_TILE.width, Math.floor((area.width - gap * (cols + 1)) / cols));
  const h = Math.max(MIN_TILE.height, Math.floor((area.height - gap * (rows + 1)) / rows));
  const out: Rect[] = [];
  for (let i = 0; i < count; i++) {
    const c = i % cols;
    const r = Math.floor(i / cols);
    out.push({ x: Math.round(area.x + gap + c * (w + gap)), y: Math.round(area.y + gap + r * (h + gap)), width: w, height: h });
  }
  return out;
}
