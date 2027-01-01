import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { SCREEN_IDS, type ScreenId } from "../content/types";
import type { Report } from "../lib/schema";
import { stageData } from "../lib/stage-data";
import {
  camera, COLUMN_CHARTS, DASH, DEAR, END, heat, look, MAJORITY, moveEntered, MOVES, PER_BLOCK, PER_COIN, PER_MORE, PER_POINT, PIE, PIECE, pieces, poseAt,
  SCENES, SCREENS, SETTLED, landedAt, START, surfaceAt, TICKS, turns, unitOf, type Kind,
} from "../scene/journey";
import { ORBIT, typescriptVortex } from "../scene/vortex";

const data = stageData(JSON.parse(readFileSync("data/published/report.json", "utf8")) as Report);
const orbits = Float32Array.from(typescriptVortex(data.days.length, 1).orbits({ clock: 50, bendX: 0, bendZ: 0, spread: 1 }));
const tenths = (v: number) => Math.round(Math.abs(v) * PER_POINT), TRAY = 0.05;
const start = (id: ScreenId) => START[SETTLED[id].scene] + SETTLED[id].from, end = (id: ScreenId) => START[SETTLED[id].scene] + SETTLED[id].to;
const middle = (id: ScreenId) => (start(id) + end(id)) / 2;

/** Every label a screen hangs in the scene, with its size in pixels and the side of the anchor it stands on. */
const labels = (id: ScreenId, wide: boolean): { at: string; w: number; h: number; side: "over" | "under" | "left" | "right" }[] => {
  const value = wide ? { w: 40, h: 20 } : { w: 25, h: 14 }, name = wide ? { w: 36, h: 16 } : { w: 18, h: 13 };
  switch (id) {
    case "oil": return [
      ...Array.from({ length: 12 }, (_, i) => ({ at: `month:${i}`, w: wide ? 30 : 24, h: name.h, side: "under" as const })),
      ...TICKS.oil.map((v) => ({ at: `oil:tick:${v}`, w: wide ? 38 : 30, h: name.h, side: "left" as const })),
    ];
    case "gulf": return data.gulf.flatMap((_, i) => [{ at: `gulf:${i}`, w: wide ? 96 : 46, h: wide ? 50 : 44, side: "over" as const }, { at: `gulf:${i}:foot`, w: wide ? 58 : 40, h: value.h, side: "under" as const }]);
    case "politics": return [{ at: "seats:dem", w: 110, h: 40, side: "under" }, { at: "seats:rep", w: 110, h: 40, side: "under" }, { at: "seats:majority", w: 130, h: 16, side: "over" }];
    case "prices": case "growth": case "markets": case "tech": return data[id].values.flatMap((v, i) => [
      { at: `${id}:${i}${v < 0 ? ":foot" : ""}`, ...value, side: v < 0 ? "under" as const : "over" as const }, { at: `${id}:${i}:base`, ...name, side: "under" as const },
    ]).concat([...TICKS[id], 0].map((v) => ({ at: `${id}:tick:${v}`, w: wide ? 40 : 28, h: name.h, side: "left" as never })));
    case "disasters": return [...data.disasters.flatMap((_, i) => [{ at: `disaster:${i}`, w: 56, h: value.h, side: "over" as const }, { at: `disaster:${i}:base`, w: wide ? 124 : 60, h: wide ? 16 : 28, side: "under" as const }]),
      { at: "disaster:insured", w: 80, h: 16, side: "right" as const }, { at: "disaster:uninsured", w: 80, h: 16, side: "right" as const }];
    case "forecast": return [...data.pairs.flat().map((_, i) => ({ at: `pair:${i}`, w: wide ? 80 : 44, h: wide ? 28 : 18, side: "over" as const })), ...data.pairs.map((_, i) => ({ at: `place:${i}`, w: 100, h: 16, side: "under" as const }))];
    case "forecast-more": return [...data.more.flat().map((_, i) => ({ at: `more:${i}`, w: wide ? 90 : 48, h: wide ? 28 : 18, side: "over" as const })), ...data.more.map((_, i) => ({ at: `more-place:${i}`, w: 120, h: 16, side: "under" as const }))];
    default: return [];
  }
};

describe.each([["wide", true, 1440, 900], ["tall", false, 390, 844]] as const)("the pieces on a %s screen", (_, wide, width, height) => {
  const cast = pieces(data, wide), track = camera(wide), clear = wide ? 12 : 8;
  const at = (t: number) => { const out = new Float32Array(cast.count * PIECE); cast.write(t, orbits, out); return out; };
  type Part = { x: number; y: number; z: number; r: number; low: number; high: number };
  /** Every piece that stands for something at a moment, grouped by what it stands for. */
  const groups = (t: number, kind: Kind) => {
    const list = at(t), found = new Map<number, Part[]>();
    for (let i = 0; i < cast.count; i++) {
      const means = cast.meaning(t, i), o = i * PIECE;
      if (!means || means.kind !== kind || list[o + 3]! < 0.01) continue;
      const y = list[o + 1]!, h = list[o + 5]! / 2;
      found.set(means.index, [...(found.get(means.index) ?? []), { x: list[o]!, y, z: list[o + 2]!, r: list[o + 3]!, low: y - h, high: y + h }]);
    }
    return found;
  };
  const top = (parts: Part[]) => Math.max(...parts.map((p) => p.high)), bottom = (parts: Part[]) => Math.min(...parts.map((p) => p.low));
  const pixel = (t: number, x: number, y: number, z: number) => {
    const pose = poseAt(track, t), p = look(pose, x, y, z), unit = unitOf(width, height);
    return [((((p.x * 2) / pose.span) * (unit / width) + pose.ox + 1) / 2) * width, ((1 - ((p.y * 2) / pose.span) * (unit / height) - pose.oy) / 2) * height] as const;
  };

  it("has one tile for each trading day, as tall as the price from zero, and the peak on top", () => {
    const days = groups(middle("oil"), "day"), dearest = Math.max(...data.days.map((d) => d.price));
    expect(days.size).toBe(data.days.length);
    const size = (i: number) => days.get(i)![0]!.high - days.get(i)![0]!.low, peak = data.days.findIndex((d) => d.price === dearest);
    data.days.forEach(({ price }, i) => {
      expect(days.get(i)).toHaveLength(1);
      expect(size(i) / size(peak)).toBeCloseTo(price / dearest, 4);
      if (i !== peak) expect(size(i)).toBeLessThan(size(peak));
    });
  });

  it("keeps the top of the peak in sight", () => {
    for (const t of [start("oil"), end("oil")]) {
      const list = [...groups(t, "day").entries()], peak = data.days.findIndex((d) => d.price === Math.max(...data.days.map((e) => e.price)));
      const [x, y] = pixel(t, ...cast.anchor(`day:${peak}`, t));
      const over = list.filter(([i, [d]]) => i !== peak && d!.z > groups(t, "day").get(peak)![0]!.z).filter(([, [d]]) => {
        const [u, v] = pixel(t, d!.x, d!.high, d!.z), half = Math.abs(pixel(t, d!.x + d!.r, d!.high, d!.z)[0] - u);
        return Math.abs(u - x) < half && v < y + 3;
      });
      expect(over).toHaveLength(0);
    }
  });

  it("hangs each Gulf column at its exact figure", () => {
    const columns = groups(middle("gulf"), "gulf"), depth = (i: number) => bottom(columns.get(i)!) + TRAY;
    data.gulf.forEach(({ value }, i) => {
      expect(columns.get(i)).toHaveLength(Math.ceil(Math.abs(value)));
      expect(depth(i) / depth(0)).toBeCloseTo(value / data.gulf[0]!.value, 1);
      expect(depth(i)).toBeLessThan(0);
    });
  });

  it("gives every seat in the House one coin, with the majority aisle after seat 218", () => {
    const { dem, rep, open } = data.politics, seats = groups(middle("politics"), "seat"), all = [...seats.values()].flat();
    expect(all).toHaveLength(435);
    expect([0, 1, 2].map((party) => seats.get(party)?.length ?? 0)).toEqual([dem, rep, open]);
    expect(all.filter((s) => s.x < 0)).toHaveLength(MAJORITY);
    // Blocks do not mix: by angle, every Democrat comes before every Republican.
    const angle = (s: Part) => Math.atan2(0.85 - s.z + 1e-5, s.x);
    expect(Math.min(...seats.get(0)!.map(angle))).toBeGreaterThanOrEqual(Math.max(...seats.get(1)!.map(angle)));
    all.forEach((s, i) => all.slice(i + 1).forEach((o) => expect(Math.hypot(s.x - o.x, s.y - o.y, s.z - o.z)).toBeGreaterThan(s.r * 1.9)));
  });

  it.each(COLUMN_CHARTS)("stacks coins to each value and marks the last one: %s", (name) => {
    const { values, years } = data[name], t = middle(name), stacks = groups(t, "coin"), size = (i: number) => (values[i]! < 0 ? bottom(stacks.get(i)!) + TRAY : top(stacks.get(i)!));
    expect(years.at(-1)).toBe(2026);
    const best = values.indexOf(Math.max(...values)), scale = size(best) / values[best]!;
    values.forEach((value, i) => {
      expect(stacks.get(i)).toHaveLength(Math.ceil(Math.abs(value) / PER_COIN[name] - 1e-6));
      // To within the gap between two coins.
      expect(Math.abs(size(i) / scale - value)).toBeLessThan(PER_COIN[name] * 0.1);
    });
    expect(cast.standing(t)).toEqual({ kind: "coin", chart: name });
  });

  it("builds a block for each $5 billion of losses, at most four to a layer", () => {
    const towers = groups(middle("disasters"), "block"), tall = (i: number) => towers.get(i)!.length;
    data.disasters.forEach(({ total }, i) => {
      expect(tall(i)).toBe(Math.ceil(total / PER_BLOCK));
      const layers = Map.groupBy(towers.get(i)!, (b) => b.low.toFixed(3));
      expect(Math.max(...[...layers.values()].map((l) => l.length))).toBe(4);
    });
  });

  it("builds the 2026 and 2027 pairs", () => {
    const stacks = groups(middle("forecast"), "coin"), more = groups(middle("forecast-more"), "coin");
    data.pairs.forEach(([now, next], i) => {
      expect(stacks.get(i * 2)).toHaveLength(tenths(now));
      expect(stacks.get(i * 2 + 1)).toHaveLength(Math.ceil(tenths(next) / DASH));
    });
    data.more.forEach((pair, i) => {
      pair.forEach((value, k) => expect(more.get(i * 2 + k)).toHaveLength(Math.ceil(value / PER_MORE[i]! - 1e-6)));
      const [now, next] = [0, 1].map((k) => cast.anchor(`more:${i * 2 + k}`, middle("forecast-more"))[1]) as [number, number];
      expect(now / next).toBeCloseTo(pair[0] / pair[1], 5);
    });
  });

  it("centres every label on its column", () => {
    const axes: [ScreenId, string, number][] = [
      ...data.gulf.flatMap((_, i): [ScreenId, string, number][] => [["gulf", `gulf:${i}`, i], ["gulf", `gulf:${i}:foot`, i]]),
      ...COLUMN_CHARTS.flatMap((name) => data[name].values.flatMap((_, i): [ScreenId, string, number][] => ["", ":foot", ":base"].map((edge) => [name, `${name}:${i}${edge}`, i]))),
      ...data.pairs.flat().map((_, i): [ScreenId, string, number] => ["forecast", `pair:${i}`, i]),
    ];
    for (const [id, name, i] of axes) for (const t of [start(id), end(id)]) {
      const axis = groups(t, id === "gulf" ? "gulf" : "coin").get(i)![0]!, [x, y] = pixel(t, ...cast.anchor(name, t));
      // The same height on the axis of the column.
      expect(Math.abs(x - pixel(t, axis.x, cast.anchor(name, t)[1], axis.z)[0]), name).toBeLessThan(0.5);
      expect(Number.isFinite(y)).toBe(true);
    }
  });

  it("paints only the AI slice magenta, on both job screens", () => {
    const ai = data.reasons.findIndex((r) => r.id === "ai");
    for (const id of ["jobs", "ai-jobs"] as const) cast.slices(middle(id)).forEach((s, i) => expect(s.tone[0] > s.tone[1]).toBe(i === ai));
  });

  it("moves and fades the pie without a jump, from the first slice to the last", () => {
    const step = 0.004;
    let last = cast.slices(START.jobs);
    for (let t = START.jobs + step; t < START.disasters + 0.25; t += step) {
      const now = cast.slices(t);
      // The 2025 twin joins and leaves while it cannot be seen.
      now.slice(last.length).forEach((s) => expect(s.solid).toBeLessThan(0.01));
      last.forEach((a, i) => {
        const b = now[i]!;
        for (const key of ["x", "y", "z", "size", "rise", "solid"] as const) expect(Math.abs(b[key] - a[key]), `${key} of slice ${i} at ${t.toFixed(3)}`).toBeLessThan(0.09);
      });
      last = now;
    }
    expect(Math.max(...last.map((s) => s.solid))).toBe(0);
  });

  it("leaves only the two years standing on the ground when their words are in", () => {
    const ai = data.reasons.findIndex((r) => r.id === "ai");
    cast.slices(start("ai-jobs")).forEach((s, i, all) => {
      expect(s.solid).toBe(i === ai || i === all.length - 1 ? 1 : 0);
      if (s.solid) { expect(s.y).toBeCloseTo(0, 6); expect(s.rise).toBeCloseTo(1, 2); }
    });
  });

  it("cuts a pie whose slices match the shares and close the circle", () => {
    const slices = cast.slices(middle("jobs")), total = data.reasons.reduce((sum, r) => sum + r.value, 0);
    expect(slices).toHaveLength(data.reasons.length);
    slices.forEach((s, i) => {
      expect((s.to - s.from) / (Math.PI * 2)).toBeCloseTo(data.reasons[i]!.value / total, 6);
      if (i) expect(s.from).toBeCloseTo(slices[i - 1]!.to, 6);
    });
    expect(slices.at(-1)!.to - slices[0]!.from).toBeCloseTo(Math.PI * 2, 6);
  });

  it("stands 2025 beside 2026 in true proportion by volume", () => {
    const list = cast.slices(middle("ai-jobs")), before = list.at(-1)!, now = list[data.reasons.findIndex((r) => r.id === "ai")]!;
    expect(list).toHaveLength(data.reasons.length + 1);
    expect((before.size / now.size) ** 3).toBeCloseTo(data.aiCuts[0] / data.aiCuts[1], 6);
    expect(before.x + PIE.radius * before.size).toBeLessThan(now.x + PIE.radius * now.size);
  });

  it.each(SCREEN_IDS)("holds every piece still while a chart is read: %s", (id) => {
    expect(MOVES.filter((m) => m.start < end(id) && m.end > start(id))).toEqual([]);
    const first = at(start(id)), last = at(end(id));
    expect(last).toEqual(first);
    expect(cast.standing(start(id))).toEqual(cast.standing(end(id)));
    const [a, b] = [cast.slices(start(id)), cast.slices(end(id))];
    a.forEach((s, i) => { expect(s.rise).toBeCloseTo(b[i]!.rise, 2); expect(s.x).toBeCloseTo(b[i]!.x, 2); });
  });

  it("depends only on the scroll position, so scrolling back undoes everything", () => {
    const times = Array.from({ length: 60 }, (_, i) => (i / 59) * END), forward = times.map(at);
    expect(forward.every((list) => list.every(Number.isFinite))).toBe(true);
    [...times.keys()].reverse().forEach((i) => expect(at(times[i]!)).toEqual(forward[i]));
  });

  it("moves without jumps", () => {
    // Two thousandths of a screen is about two pixels of scroll. The fastest piece makes a full turn
    // at the widest radius in half a screen, which is 0.16 here. A jump would be far more.
    const tiny = 0.002;
    for (let t = 0, b = at(0); t < END; t += tiny) {
      const a = b, p = poseAt(track, t), q = poseAt(track, t + tiny);
      b = at(t + tiny);
      expect(Math.abs(p.yaw - q.yaw)).toBeLessThan(0.01);
      expect(Math.abs(p.span - q.span)).toBeLessThan(0.02);
      let worst = 0, turned = 0;
      for (let o = 0; o < cast.count * PIECE; o += PIECE) {
        if (Math.min(a[o + 3]!, b[o + 3]!) < 0.02) continue;
        worst = Math.max(worst, Math.hypot(a[o]! - b[o]!, a[o + 1]! - b[o + 1]!, a[o + 2]! - b[o + 2]!));
        // The way the face points.
        const face = (l: Float32Array) => [-Math.sin(l[o + 8]!) * Math.cos(l[o + 9]!), Math.cos(l[o + 8]!), -Math.sin(l[o + 8]!) * Math.sin(l[o + 9]!)], u = face(a), v = face(b);
        turned = Math.max(turned, Math.hypot(u[0]! - v[0]!, u[1]! - v[1]!, u[2]! - v[2]!));
      }
      expect(worst, `at ${t.toFixed(2)}`).toBeLessThan(0.2);
      expect(turned, `turn at ${t.toFixed(2)}`).toBeLessThan(0.3);
    }
  });

  it.each(SCREEN_IDS)("keeps the chart in its own part of the screen: %s", (id) => {
    for (const t of [start(id), middle(id), end(id)]) {
      const list = at(t);
      for (let o = 0; o < list.length; o += PIECE) {
        const r = list[o + 3]!;
        if (r < 1e-3 || t > START.jobs && t < START.disasters) continue;
        for (const dx of [-0.85, 0.85]) for (const dy of [-0.5, 0.5]) {
          const [x, y] = pixel(t, list[o]! + dx * r, list[o + 1]! + dy * list[o + 5]!, list[o + 2]!);
          expect(x).toBeGreaterThan(wide ? width * 0.38 : 4); expect(x).toBeLessThan(width - 4);
          expect(y).toBeGreaterThan(wide ? 92 : height * 0.3); expect(y).toBeLessThan(wide ? height - 150 : height * 0.72);
        }
      }
    }
  });

  it.each(SCREEN_IDS)("keeps labels on screen and apart: %s", (id) => {
    for (const t of [start(id), end(id)]) {
      const boxes = labels(id, wide).map(({ at: name, w, h, side }) => {
        const [x, y] = pixel(t, ...cast.anchor(name, t));
        const left = side === "left" ? x - 8 - w : side === "right" ? x + 8 : x - w / 2, over = side === "over" ? y - clear - h : side === "under" ? y + clear : y - h / 2;
        return { name, left, right: left + w, top: over, bottom: over + h };
      });
      for (const b of boxes) {
        expect(b.left, `${b.name} left`).toBeGreaterThan(wide ? width * 0.37 : 2); expect(b.right, `${b.name} right`).toBeLessThan(width);
        expect(b.top, `${b.name} top`).toBeGreaterThan(wide ? 80 : height * 0.29); expect(b.bottom, `${b.name} bottom`).toBeLessThan(wide ? height - 140 : height * 0.735);
      }
      boxes.forEach((a, i) => boxes.slice(i + 1).forEach((b) => {
        const apart = Math.max(a.left - b.right, b.left - a.right, a.top - b.bottom, b.top - a.bottom);
        expect(apart, `${a.name} and ${b.name} at ${t.toFixed(2)}`).toBeGreaterThan(0);
      }));
    }
  });
});

describe("the story", () => {
  it("starts each chapter where the one before ends", () => {
    SCENES.slice(1).forEach((name, i) => expect(START[name]).toBeCloseTo(START[SCENES[i]!] + SCREENS[SCENES[i]!]));
  });

  it("settles every screen inside its own scene, in order", () => {
    SCREEN_IDS.forEach((id, i) => {
      const { scene, from, to } = SETTLED[id];
      expect(from).toBeGreaterThan(0); expect(to).toBeGreaterThan(from); expect(to).toBeLessThan(SCREENS[scene]);
      if (i) expect(start(id)).toBeGreaterThan(end(SCREEN_IDS[i - 1]!));
    });
  });

  it("says the pieces have landed once per chart, and never blinks", () => {
    const run = (times: number[]) => { let was = false, flips = 0; for (const t of times) { const next = landedAt(t, was); if (next !== was) flips++; was = next; } return flips; };
    const down = Array.from({ length: 6000 }, (_, i) => (i / 5999) * END), stands = SCREEN_IDS.length + 2;
    // The cover starts landed, so each stand but the last is one turn on and one turn off.
    expect(run(down)).toBe(stands * 2 - 1);
    expect(run([...down].reverse())).toBe(stands * 2 - 1);
    for (const id of SCREEN_IDS) for (const edge of [start(id) - 0.04, end(id) + 0.05]) expect(run(Array.from({ length: 50 }, (_, i) => edge + (i % 2 ? 0.01 : -0.01)))).toBeLessThan(2);
    for (const id of SCREEN_IDS) expect([landedAt(start(id), false), landedAt(end(id), false)]).toEqual([true, true]);
  });

  it("marks exactly the days at $100 or more", () => {
    const mark = heat(DEAR), dear = data.days.filter((d) => d.price >= DEAR);
    expect(data.days.filter((d) => heat(d.price).every((v, i) => v === mark[i]))).toHaveLength(dear.length);
    expect(heat(62)[1]).toBeGreaterThan(heat(80)[1]);
    expect(heat(80)[1]).toBeGreaterThan(heat(99)[1]);
  });

  it.each([[1440, 900], [390, 844]])("tells the navbar what is behind it at %i by %i", (w, h) => {
    const at = turns(w, h);
    for (const [from, to] of Object.values(at)) expect(to).toBeGreaterThan(from);
    const seen = SCREEN_IDS.map((id) => [surfaceAt(start(id), w, h), surfaceAt(end(id), w, h)]);
    expect(seen).toEqual(SCREEN_IDS.map((id) => { const { scene } = SETTLED[id], s = scene === "jobs" ? "pink" : scene === "outlook" ? "dark" : "pale"; return [s, s]; }));
    expect(surfaceAt(END, w, h)).toBe("pale");
  });

  it("gives every day a place in the wind", () => expect(orbits).toHaveLength(data.days.length * ORBIT));
});

it("a change of chart is noticed once, from either side", () => {
  MOVES.forEach((move, i) => {
    const middle = (move.start + move.end) / 2;
    expect(moveEntered(move.start - 0.01, move.start + 0.01)).toBe(i);
    expect(moveEntered(move.end + 0.01, move.end - 0.01)).toBe(i);
    expect(moveEntered(middle, middle + 0.01)).toBe(-1);
    expect(moveEntered(move.start + 0.01, move.start - 0.01)).toBe(-1);
  });
  expect(moveEntered(0, 0.1)).toBe(-1);
});
