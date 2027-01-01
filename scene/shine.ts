/**
 * The shine on the year: one light that lies over its flat digits as over a lacquered sheet. It has a crisp edge in front, with a bright lip,
 * and fades out behind. A faint thin line runs ahead of it. The hero draws it on the graphics chip, the card and the logo with a canvas,
 * the plain page with CSS.
 */

/** How far the light leans to the right over the height of a digit, in heights. */
export const LEAN = 0.5;
/** Shares of the width of a digit, which is a quarter of the year. Behind the edge: the lip, the bright part, and where it has faded. Ahead: the line. */
const LIP = 0.07, BRIGHT = 0.25, FADED = 0.85, AHEAD = 0.085, LINE = 0.018;
/** The bright part and the line, when the lip is 1. */
const BODY = 0.6, THIN = 0.3;

/** Where the light rests: over the joint of the first two digits. */
export const REST = 0.31;

/** The digits' own colour, the same colour in the light, and how much of it the resting light has. */
export const TONES = {
  ink: { base: "#0f2a25", light: "#3f7d6c", still: 0.32 },
  /** For dark grounds. */
  pale: { base: "#e1eae4", light: "#ffffff", still: 0.75 },
} as const;
export type Tone = keyof typeof TONES;

/** Where the edge is at the top of the digits, in heights from the left end of a year of this width: `way` 0 is just before the first digit, 1 just after the last. */
export const place = (way: number, width: number) => way * (width + LEAN + (FADED + AHEAD + LINE) * (width / 4)) - (AHEAD + LINE) * (width / 4);

const f = (v: number) => v.toFixed(4), rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

/** How much light falls on a point, 0 to 1. `p` is in heights from the left top corner of the year, y down, `from` comes from `place`, and `digit` is a quarter of the year's width. */
export const shineGlsl = `
const vec3 LIGHT=vec3(${rgb(TONES.ink.light).map(f).join(",")});
float shine(vec2 p,float from,float digit){
  float v=(p.x+p.y*${f(LEAN)}-from)/digit, e=max(fwidth(v),1e-5)*.75;
  float back=${f(BODY)}*(1.-smoothstep(${f(BRIGHT)},${f(FADED)},-v))+${f(1 - BODY)}*(1.-smoothstep(0.,${f(LIP)},-v));
  return back*smoothstep(e,-e,v)+${f(THIN)}*smoothstep(-e,e,v-${f(AHEAD)})*smoothstep(e,-e,v-${f(AHEAD + LINE)});
}`;

/** The same light as the stops of a gradient: a place, in widths of a digit from the edge, and its strength. Two at one place are a crisp edge. */
export const STOPS: readonly (readonly [at: number, light: number])[] = (() => {
  const ease = (t: number) => { const k = Math.min(1, Math.max(0, t)); return k * k * (3 - 2 * k); };
  const back = (v: number) => BODY * (1 - ease((v - BRIGHT) / (FADED - BRIGHT))) + (1 - BODY) * (1 - ease(v / LIP));
  const behind = [1, 0.875, 0.75, 0.625, 0.5, 0.375, 0.25, 0.125, 0].map((t) => BRIGHT + (FADED - BRIGHT) * t).concat([1, 0.75, 0.5, 0.25, 0].map((t) => LIP * t));
  return [...behind.map((v) => [-v, back(v)] as const), [0, 0], [AHEAD, 0], [AHEAD, THIN], [AHEAD + LINE, THIN], [AHEAD + LINE, 0]];
})();

/**
 * Lays the light over digits that are already painted. Only what is on the canvas takes it, so paint the digits alone on a clear layer.
 * The box is the whole year, from the top of the digits to their foot, in the units of the pen.
 */
export function shine(pen: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D, x: number, y: number, width: number, height: number, tone: Tone = "ink", way = REST, strength: number = TONES[tone].still) {
  const digit = width / 4, from = place(way, width / height) * height, start = from - FADED * digit, long = (FADED + AHEAD + LINE) * digit + 2, k = 1 + LEAN * LEAN;
  const at = (u: number) => [x + u / k, y + (u * LEAN) / k] as const, light = pen.createLinearGradient(...at(start), ...at(start + long)), t = pen.getTransform();
  // A crisp edge is one pixel of the canvas wide, or it would have steps.
  const pixel = 0.5 / Math.hypot(t.a, t.b), color = TONES[tone].light;
  STOPS.forEach(([v, much], i) => {
    const side = STOPS[i + 1]?.[0] === v ? -pixel : STOPS[i - 1]?.[0] === v ? pixel : 0;
    light.addColorStop(Math.min(1, Math.max(0, (v * digit + side + FADED * digit) / long)), color + Math.round(much * 255).toString(16).padStart(2, "0"));
  });
  pen.save();
  pen.globalCompositeOperation = "source-atop"; pen.globalAlpha *= strength; pen.fillStyle = light;
  pen.fillRect(x, y - height * 0.05, width, height * 1.1); pen.restore();
}

/** The resting light as a CSS background for text. `width` is that of the year in heights, `height` is that of a digit and `inset` the room round the year, both in em. */
export function sheen(width: number, height: number, inset: readonly [x: number, y: number]) {
  const { base, light, still } = TONES.ink, long = Math.hypot(1, LEAN), from = place(REST, width);
  const stops = STOPS.map(([v, much], i) => {
    const em = `${(((from + (v * width) / 4) * height + inset[0] + inset[1] * LEAN) / long).toFixed(4)}em`, side = STOPS[i + 1]?.[0] === v ? " - .5px" : STOPS[i - 1]?.[0] === v ? " + .5px" : "";
    return `color-mix(in srgb, ${light} ${(much * still * 100).toFixed(1)}%, ${base}) ${side ? `calc(${em}${side})` : em}`;
  });
  return `linear-gradient(${(90 + (Math.atan(LEAN) * 180) / Math.PI).toFixed(3)}deg, ${stops.join(", ")})`;
}
