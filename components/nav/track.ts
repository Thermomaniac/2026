import { PARTS, type Surface } from "@/content/chapters";
import { ripMeets } from "@/motion/rip";
import { turns } from "@/scene/journey";

export const CHAPTERS = PARTS.flatMap((part) => part.chapters.map((chapter) => ({ ...chapter, part })));

/** What the bar stands on. `deep` is the dark of the forecasts on stage, which is a gradient and not one flat colour. */
export type Ground = Surface | "deep";

type Span = { from: number; to: number };
export type Layout = {
  /** Where each chapter starts and ends, in scroll pixels. Null when the page does not have it. */
  spans: (Span | null)[];
  /** `rides` means the new ground scrolls with the page, so it is read from the scroll itself and not from the eased stage. */
  changes: { from: Ground; to: Ground; start: number; end: number; rides?: boolean }[];
};

const clamp = (v: number) => Math.min(1, Math.max(0, v));

/** Reads the page once. Everything after this is arithmetic on the scroll position. */
export function readLayout(bar: { top: number; bottom: number }): Layout {
  // When each new surface passes behind the bar on the moving page, in screens from the top of its section.
  const moving: Record<string, [from: number, to: number]> = turns(innerWidth, innerHeight, bar.bottom);
  const staged = document.documentElement.dataset.stage === "on";
  const find = (id: string) => {
    const node = document.getElementById(id);
    return node && node.getBoundingClientRect().top + scrollY;
  };
  // On the plain page a chapter is yours once it fills most of the screen. On stage it starts at its own top.
  const line = staged ? 0 : innerHeight * 0.4;
  const last = document.documentElement.scrollHeight - innerHeight;

  const closing = find("closing");
  const starts = CHAPTERS.map(({ id }) => (id === "card" ? closing : null) ?? find(id));
  const spans = starts.map((start, i) => {
    if (start === null) return null;
    const next = starts.slice(i + 1).find((v) => v !== null);
    const from = start - line;
    return { from, to: Math.max(from + 1, next === undefined || next === null ? last : next - line) };
  });

  const changes: Layout["changes"] = [];
  let before: Ground = "pale";
  const surfaces = [...CHAPTERS.map(({ id, surface }) => ({ id, surface: (staged && id === "outlook" ? "deep" : surface) as Ground, top: find(id) })), { id: "closing", surface: "pale" as Ground, top: closing }];
  for (const { id, surface, top } of surfaces.filter((s) => s.top !== null).sort((a, b) => a.top! - b.top!)) {
    if (surface === before) continue;
    const turn = moving[id] ?? [0, 0.15];
    // The card studio comes out of a tear in the closing screen. It is behind the bar once the upper half has passed it.
    const pin = document.querySelector<HTMLElement>("#closing > *")?.offsetHeight ?? innerHeight, met = staged && id === "card" && closing !== null ? ripMeets(bar, closing, pin, innerHeight) : null;
    changes.push(met
      ? { from: before, to: surface, start: met[0], end: met[1], rides: true }
      : staged
      ? { from: before, to: surface, start: top! + turn[0] * innerHeight, end: top! + turn[1] * innerHeight }
      : { from: before, to: surface, start: top! - bar.bottom, end: top! - bar.top });
    before = surface;
  }
  return { spans, changes };
}

/** Which chapter this is, -1 before the first, and how far through it. */
export function placeAt({ spans }: Layout, y: number) {
  let index = -1;
  spans.forEach((span, i) => { if (span && y >= span.from - 1) index = i; });
  const span = spans[index], first = spans.find((s) => s !== null);
  return { index, p: span ? clamp((y - span.from) / (span.to - span.from)) : clamp(y / Math.max(1, first?.from ?? 1)) };
}

export function surfaceAt({ changes }: Layout, y: number) {
  const change = changes.findLast((c) => (c.rides ? scrollY : y) > c.start);
  if (!change) return { from: "pale" as Ground, to: "pale" as Ground, k: 0 };
  return { from: change.from, to: change.to, k: clamp(((change.rides ? scrollY : y) - change.start) / (change.end - change.start)) };
}
