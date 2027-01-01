/** One struck coin in the look of the 3D ones: reeded edge, raised rim, a small storm in the middle. */

export type Metal = "green" | "deep" | "pink" | "chalk";
/** Edge in shadow, body, lit face, glint. */
const METALS: Record<Metal, [string, string, string, string]> = {
  green: ["#23483F", "#5F8F83", "#9CC4B8", "#E9F6F0"],
  deep: ["#08201A", "#1D463C", "#4D7F72", "#BFE0D5"],
  pink: ["#5C0439", "#B0177A", "#EC5BB0", "#FFD9EE"],
  chalk: ["#6F8880", "#C3D3CC", "#F2F7F4", "#FFFFFF"],
};

let sheet: CanvasRenderingContext2D | undefined;
/** Something round of size `r` at `x`, `y`, only partly there. It is drawn whole on a spare sheet first, or its layers would shine through one another. */
export function faded(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, show: number, draw: (on: CanvasRenderingContext2D) => void) {
  if (show <= 0.01) return;
  if (show >= 0.99) { draw(ctx); return; }
  sheet ??= document.createElement("canvas").getContext("2d")!;
  // Room for the shadow under a coin too.
  const { a, b } = ctx.getTransform(), scale = Math.hypot(a, b), half = r * 1.85, side = Math.ceil(half * 2 * scale);
  if (sheet.canvas.width < side) sheet.canvas.width = sheet.canvas.height = side;
  sheet.setTransform(1, 0, 0, 1, 0, 0);
  sheet.clearRect(0, 0, side, side);
  sheet.setTransform(scale, 0, 0, scale, (half - x) * scale, (half - y) * scale);
  draw(sheet);
  ctx.save();
  ctx.globalAlpha = show;
  ctx.drawImage(sheet.canvas, 0, 0, side, side, x - half, y - half, side / scale, side / scale);
  ctx.restore();
}

/** `lean` is how far it is turned from us in radians (0 is face on), `turn` its angle on the card. */
export function drawCoin(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, lean: number, turn: number, metal: Metal) {
  const [dark, body, lit, glint] = METALS[metal];
  const face = Math.max(0.06, Math.abs(Math.cos(lean))), ry = r * face, thick = r * 0.22 * Math.sqrt(1 - face * face) + r * 0.03;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);

  const edge = ctx.createLinearGradient(-r, 0, r, 0);
  edge.addColorStop(0, body); edge.addColorStop(0.22, glint); edge.addColorStop(0.42, body); edge.addColorStop(0.8, dark); edge.addColorStop(1, body);
  ctx.fillStyle = edge;
  ctx.beginPath();
  ctx.ellipse(0, 0, r, ry, 0, Math.PI, Math.PI * 2);
  ctx.lineTo(r, thick);
  ctx.ellipse(0, thick, r, ry, 0, 0, Math.PI);
  ctx.closePath();
  ctx.fill();
  if (r > 11 && thick > r * 0.08) {
    ctx.strokeStyle = dark; ctx.globalAlpha = 0.6; ctx.lineWidth = Math.max(0.8, r * 0.022);
    ctx.beginPath();
    const ridges = Math.min(40, Math.round(r * 0.9));
    for (let i = 1; i < ridges; i++) {
      const a = (i / ridges) * Math.PI, ex = r * Math.cos(a), ey = ry * Math.sin(a);
      ctx.moveTo(ex, ey); ctx.lineTo(ex, ey + thick);
    }
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // The light always comes from the top left of the card, however the coin is turned.
  const lx = Math.cos(-2.3 - turn) * r, ly = Math.sin(-2.3 - turn) * ry;
  const shade = (from: string, middle: string, to: string) => {
    const g = ctx.createLinearGradient(lx, ly, -lx, -ly);
    g.addColorStop(0, from); g.addColorStop(0.5, middle); g.addColorStop(1, to);
    return g;
  };
  const disc = (scale: number, fill: CanvasGradient) => { ctx.fillStyle = fill; ctx.beginPath(); ctx.ellipse(0, 0, r * scale, ry * scale, 0, 0, Math.PI * 2); ctx.fill(); };
  disc(1, shade(glint, lit, body));
  if (r > 7) {
    disc(0.84, shade(dark, body, glint));
    disc(0.79, shade(lit, body, body));
  }

  if (r > 13 && face > 0.2) {
    ctx.save();
    ctx.scale(1, face);
    ctx.lineCap = "round";
    ctx.lineWidth = r * 0.075;
    for (const [color, shift] of [[dark, 0.022], [glint, -0.018]] as const) {
      ctx.strokeStyle = color; ctx.globalAlpha = 0.8;
      for (const arm of [0, Math.PI]) {
        ctx.beginPath();
        for (let i = 0; i <= 26; i++) {
          const a = arm + i * 0.19, d = r * (0.05 + i * 0.0165);
          ctx.lineTo(Math.cos(a) * d + shift * r, Math.sin(a) * d + shift * r);
        }
        ctx.stroke();
      }
    }
    ctx.restore();
    // A soft band of light across the face.
    ctx.globalAlpha = 0.38;
    ctx.beginPath(); ctx.ellipse(0, 0, r * 0.99, ry * 0.99, 0, 0, Math.PI * 2); ctx.clip();
    const band = ctx.createLinearGradient(lx, ly, -lx, -ly);
    band.addColorStop(0.16, "rgb(255 255 255 / 0)"); band.addColorStop(0.27, "#fff"); band.addColorStop(0.33, "rgb(255 255 255 / 0)");
    ctx.fillStyle = band;
    ctx.fillRect(-r, -r, r * 2, r * 2);
  }
  ctx.restore();
}
