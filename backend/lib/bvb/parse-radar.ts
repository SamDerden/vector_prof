import { RADAR_AXIS_ORDER, type LearningProfileKey } from "./contract.ts";
import type { PdfImage } from "./pdf-document.ts";

export type RadarRead = {
  reliable: boolean;
  scores: Partial<Record<LearningProfileKey, number>>;
};

const WIDTH = 624;
const HEIGHT = 560;
const TEMPLATE_CENTER = { x: 311.6, y: 279.5 };
const TEMPLATE: Array<{ key: LearningProfileKey; x: number; y: number }> = [
  { key: "information_technology", x: 311.5, y: 89.5 },
  { key: "humanities", x: 446, y: 145 },
  { key: "economics", x: 501.5, y: 279.5 },
  { key: "technical", x: 446, y: 413.5 },
  { key: "arts_aesthetics", x: 311.5, y: 469.5 },
  { key: "natural_sciences", x: 177.5, y: 413.5 },
  { key: "defense_sports", x: 122, y: 279.5 },
  { key: "physics_math", x: 177.5, y: 145 },
];

/**
 * Баллы профилей лежат на растровой диаграмме без текстового слоя.
 * Алгоритм меряет радиус синего полигона вдоль восьми осей виджета печати.
 * Ось, которую нельзя отделить от кружка с цифрой, остаётся пустой.
 */
export function readLearningProfiles(images: PdfImage[]): RadarRead {
  const chart = images.find((image) => image.width === WIDTH && image.height === HEIGHT && darkRatio(image) > 0.4);
  if (!chart) return { reliable: false, scores: {} };
  const badges = findBadges(chart);
  const aligned = alignBadges(badges);
  if (!aligned) return { reliable: false, scores: {} };
  const scores: Partial<Record<LearningProfileKey, number>> = {};
  let reliable = true;
  for (const point of TEMPLATE) {
    const target = { x: point.x + aligned.shiftX, y: point.y + aligned.shiftY };
    const theta = Math.atan2(target.y - aligned.centerY, target.x - aligned.centerX);
    const stop = aligned.matched.get(point.key) ?? target;
    const measured = measureAxis(chart, aligned.centerX, aligned.centerY, theta, stop, aligned.orbit);
    if (measured == null) {
      reliable = false;
      continue;
    }
    scores[point.key] = measured;
  }
  if (Object.keys(scores).length < RADAR_AXIS_ORDER.length) reliable = false;
  return { reliable, scores };
}

function alignBadges(badges: Badge[]): {
  centerX: number;
  centerY: number;
  orbit: number;
  shiftX: number;
  shiftY: number;
  matched: Map<LearningProfileKey, Badge>;
} | null {
  const used = new Set<number>();
  const pairs: Array<{ dx: number; dy: number }> = [];
  const matched = new Map<LearningProfileKey, Badge>();
  for (const badge of badges) {
    let best = -1;
    let bestDistance = 14;
    TEMPLATE.forEach((point, index) => {
      if (used.has(index)) return;
      const distance = Math.hypot(badge.x - point.x, badge.y - point.y);
      if (distance < bestDistance) {
        best = index;
        bestDistance = distance;
      }
    });
    if (best < 0) return null;
    used.add(best);
    const point = TEMPLATE[best]!;
    matched.set(point.key, badge);
    pairs.push({ dx: badge.x - point.x, dy: badge.y - point.y });
  }
  if (pairs.length < 6) return null;
  const shiftX = average(pairs.map((pair) => pair.dx));
  const shiftY = average(pairs.map((pair) => pair.dy));
  const centerX = TEMPLATE_CENTER.x + shiftX;
  const centerY = TEMPLATE_CENTER.y + shiftY;
  const orbit = median(TEMPLATE.map((point) => Math.hypot(point.x + shiftX - centerX, point.y + shiftY - centerY)));
  if (orbit < 160 || orbit > 220) return null;
  return { centerX, centerY, orbit, shiftX, shiftY, matched };
}

type Badge = { x: number; y: number };

function findBadges(image: PdfImage): Badge[] {
  const blue = mask(image, (r, g, b) => b > 230 && g > 130 && g < 200 && r < 140);
  const gray = erode(mask(image, (r, g, b) => r > 175 && g > 175 && b > 175 && Math.abs(r - g) < 30 && Math.abs(r - b) < 45), 3);
  const badges: Badge[] = [];
  for (const component of components(blue)) {
    if (component.area > 800 && component.area < 1800 && component.span < 48) {
      badges.push({ x: component.x, y: component.y });
    }
  }
  for (const component of components(gray)) {
    if (component.area >= 400 && component.span <= 42) badges.push({ x: component.x, y: component.y });
  }
  return dedupe(badges);
}

function measureAxis(
  image: PdfImage,
  centerX: number,
  centerY: number,
  theta: number,
  badge: Badge | null,
  orbit: number,
): number | null {
  const dx = Math.cos(theta);
  const dy = Math.sin(theta);
  const limit = orbit - 8;
  let last = 0;
  let gap = 0;
  let seen = false;
  for (let distance = 4; distance < limit; distance += 1) {
    const x = Math.round(centerX + dx * distance);
    const y = Math.round(centerY + dy * distance);
    if (badge && Math.hypot(x - badge.x, y - badge.y) < 16) return null;
    if (blueFill(image, x, y)) {
      seen = true;
      last = distance;
      gap = 0;
    } else if (seen) {
      gap += 1;
      if (gap > 4) break;
    }
  }
  const raw = seen ? ((last - 0.75) / orbit) * 10 : null;
  if (!seen || !raw || last < 20) return null;
  const tenth = Math.round(raw * 10) / 10;
  if (tenth < 1 || tenth > 10) return null;
  if (Math.abs(raw - tenth) > 0.045) return null;
  return tenth;
}

function blueFill(image: PdfImage, x: number, y: number): boolean {
  let hits = 0;
  let seen = 0;
  for (let dy = -1; dy <= 1; dy += 1) {
    for (let dx = -1; dx <= 1; dx += 1) {
      const pixel = at(image, x + dx, y + dy);
      if (!pixel) continue;
      seen += 1;
      if (pixel[2] > 150 && pixel[2] > pixel[0] + 30 && pixel[1] > 70) hits += 1;
    }
  }
  return seen > 0 && hits / seen > 0.45;
}

function darkRatio(image: PdfImage): number {
  let dark = 0;
  const pixels = image.width * image.height;
  for (let index = 0; index < pixels; index += 40) {
    if ((image.rgba[index * 4] ?? 255) < 30) dark += 1;
  }
  return dark / Math.ceil(pixels / 40);
}

function mask(image: PdfImage, test: (r: number, g: number, b: number) => boolean): Uint8Array {
  const out = new Uint8Array(image.width * image.height);
  for (let index = 0; index < out.length; index += 1) {
    const offset = index * 4;
    if (test(image.rgba[offset] ?? 0, image.rgba[offset + 1] ?? 0, image.rgba[offset + 2] ?? 0)) out[index] = 1;
  }
  return out;
}

function erode(source: Uint8Array, times: number): Uint8Array {
  let current = source;
  for (let step = 0; step < times; step += 1) {
    const next = new Uint8Array(current.length);
    for (let y = 1; y < HEIGHT - 1; y += 1) {
      for (let x = 1; x < WIDTH - 1; x += 1) {
        let keep = 1;
        for (let dy = -1; dy <= 1 && keep; dy += 1) {
          for (let dx = -1; dx <= 1; dx += 1) {
            if (!current[(y + dy) * WIDTH + (x + dx)]) {
              keep = 0;
              break;
            }
          }
        }
        next[y * WIDTH + x] = keep;
      }
    }
    current = next;
  }
  return current;
}

type Component = { area: number; x: number; y: number; span: number };

function components(source: Uint8Array): Component[] {
  const seen = new Uint8Array(source.length);
  const found: Component[] = [];
  for (let start = 0; start < source.length; start += 1) {
    if (!source[start] || seen[start]) continue;
    const stack = [start];
    seen[start] = 1;
    let area = 0;
    let sumX = 0;
    let sumY = 0;
    let minX = WIDTH;
    let maxX = 0;
    let minY = HEIGHT;
    let maxY = 0;
    while (stack.length) {
      const index = stack.pop()!;
      const x = index % WIDTH;
      const y = Math.floor(index / WIDTH);
      area += 1;
      sumX += x;
      sumY += y;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
      const neighbors = [index - 1, index + 1, index - WIDTH, index + WIDTH];
      for (const next of neighbors) {
        if (next < 0 || next >= source.length || seen[next] || !source[next]) continue;
        if (Math.abs((next % WIDTH) - x) > 1) continue;
        seen[next] = 1;
        stack.push(next);
      }
    }
    found.push({ area, x: sumX / area, y: sumY / area, span: Math.max(maxX - minX, maxY - minY) });
  }
  return found;
}

function at(image: PdfImage, x: number, y: number): [number, number, number] | null {
  if (x < 0 || y < 0 || x >= image.width || y >= image.height) return null;
  const offset = (y * image.width + x) * 4;
  return [image.rgba[offset] ?? 0, image.rgba[offset + 1] ?? 0, image.rgba[offset + 2] ?? 0];
}

function dedupe(badges: Badge[]): Badge[] {
  const kept: Badge[] = [];
  for (const badge of badges) {
    if (kept.some((item) => Math.hypot(item.x - badge.x, item.y - badge.y) < 30)) continue;
    kept.push(badge);
  }
  return kept;
}

function average(values: number[]): number {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid]! : ((sorted[mid - 1] ?? 0) + (sorted[mid] ?? 0)) / 2;
}
