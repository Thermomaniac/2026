/**
 * The ring that says the storm can be dragged. It lies flat round the funnel and is seen from just above, so a circle
 * squashed to `TILT` is all the perspective it needs. Turning a part of the circle then slides it along the ring.
 */
export const TILT = 0.3;
/** Where an arrow ends, in turns from the nearest point of the ring. */
const END = 0.17;

const at = (r: number, a: number) => [r * Math.sin(a), r * Math.cos(a)] as const;
const n = (v: number) => v.toFixed(1);

/** Paths for a ring of radius r with room for a word of a given width at the front. `line` is where the word stands, in pixels of the page. */
export function orbit(r: number, word: number) {
  const from = Math.asin(Math.min(0.8, (word / 2 + 8) / r)), to = END * Math.PI * 2;
  const arrow = (side: -1 | 1) => {
    const [x0, y0] = at(r, from), [x1, y1] = at(r, to), barb = Math.min(15, 8 + r * 0.05);
    // The head is drawn as it is seen, then stretched back, so the squash leaves it sharp.
    const way = Math.atan2(-Math.sin(to) * TILT, Math.cos(to));
    const leg = (turn: number) => `${n(side * (x1 - barb * Math.cos(way + turn)))} ${n(y1 - (barb * Math.sin(way + turn)) / TILT)}`;
    return `M${n(side * x0)} ${n(y0)}A${n(r)} ${n(r)} 0 0 ${side < 0 ? 1 : 0} ${n(side * x1)} ${n(y1)}M${leg(-0.72)}L${n(side * x1)} ${n(y1)}L${leg(0.72)}`;
  };
  const [bx, by] = at(r, to + 0.36);
  return {
    left: arrow(-1), right: arrow(1),
    back: `M${n(-bx)} ${n(by)}A${n(r)} ${n(r)} 0 1 1 ${n(bx)} ${n(by)}`,
    round: `M${n(-r)} 0A${n(r)} ${n(r)} 0 1 1 ${n(r)} 0A${n(r)} ${n(r)} 0 1 1 ${n(-r)} 0Z`,
    line: `M${n(-r)} 0A${n(r)} ${n(r * TILT)} 0 0 0 ${n(r)} 0`,
  };
}
