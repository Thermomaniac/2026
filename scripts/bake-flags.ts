/**
 * Draws the seven flag faces and strikes the still coins. Run with `node scripts/bake-flags.ts` on a Mac with Chrome:
 * the Arabic is set in Kufi Standard and Diwan Thuluth, which come with macOS.
 *   public/flags/atlas.png    the flat faces, side by side, for the coins in the scene
 *   public/flags/<id>.webp    each coin at rest, drawn by the scene's own renderer, for the plain page
 */
import { execFile } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { stripTypeScriptTypes } from "node:module";

const root = new URL("../", import.meta.url), put = new URL("public/flags/", root);

const page = `<!doctype html><meta charset="utf-8"><body><script type="module">
import { ATLAS, FLAG, FLAGS, THICK, facing, fall, STILL } from "/scene/flags.ts";
import { createRenderer, QUALITY } from "/scene/renderer.ts";
import { PIECE } from "/scene/journey.ts";

/* Every face is drawn on a 360 unit square, for the circle that fits in it. Colours are the official ones. */
const WHITE = "#fff", BLACK = "#0b0c0c";
const bands = (...tones) => tones.map((c, i) => '<path d="M-20 ' + (i ? i * 120 : -20) + 'h400v' + (i % 2 ? 120 : 140) + 'h-400z" fill="' + c + '"/>').join("");
const all = (c) => '<path d="M-20-20h400v400h-400z" fill="' + c + '"/>';
/** White at the hoist, ending in points. */
const points = (n, from, deep) => '<path fill="#fff" d="M-20-20H' + from + 'V0' + Array.from({ length: n }, (_, i) => "L" + (from + deep) + " " + ((i + 0.5) * 360) / n + "L" + from + " " + ((i + 1) * 360) / n).join("") + 'V380H-20z"/>';
const words = (text, x, y, size, font, fill, wide, more = "") => '<text x="' + x + '" y="' + y + '" font-family="' + font + '" font-size="' + size + '" fill="' + fill + '" text-anchor="middle" direction="rtl" xml:lang="ar" textLength="' + wide + '" lengthAdjust="spacingAndGlyphs" ' + more + '>' + text + '</text>';
const takbir = "الله أكبر", shahada = "لا إله إلا الله محمد رسول الله";
/** The emblem of Iran: four crescents and a sword, in the proportions of the standard. */
const half = '<path d="M-.54815.83638A.912046.912046 0 0 0 .32855-.7222 1 1 0 0 1-.54815.83638"/><path d="M.618339.661409A.763932.763932 0 0 0 .421644-.742442 1 1 0 0 1 .618339.661409"/><path d="M0 1-.05 0 0-.787278A.309995.309995 0 0 0 .118034-.688191V-.100406L.077809.892905z"/><path d="M-.02-.85 0-.831217A.14431.14431 0 0 0 .252075-.967708.136408.136408 0 0 1 0-.924634"/>';
const FACES = {
  kuwait: bands("#009A44", WHITE, "#C8102E") + '<path d="M-20-20V380L-16 375L124 240V120L-16-15z" fill="' + BLACK + '"/>',
  iraq: bands("#CE1126", WHITE, BLACK) + words(takbir, 180, 204, 88, "KufiStandardGK", "#007A3D", 216),
  qatar: all("#8A1538") + points(9, 112, 42),
  bahrain: all("#DA291C") + points(5, 104, 62),
  iran: bands("#239F40", WHITE, "#DA0000")
    + [0, 1, 2, 3, 4, 5].map((i) => words(takbir, 180 + (i - 2.5) * 50, 114, 19, "KufiStandardGK", WHITE, 43) + words(takbir, 180 + (i - 2.5) * 50, 260, 19, "KufiStandardGK", WHITE, 43)).join("")
    + '<g transform="translate(180 181) scale(45)" fill="#DA0000">' + half + '<g transform="scale(-1 1)">' + half + '</g></g>',
  uae: bands("#00843D", WHITE, BLACK) + '<path d="M-20-20h136v400H-20z" fill="#C8102E"/>',
  "saudi-arabia": all("#005430") + words(shahada, 180, 194, 82, "DiwanThuluth", WHITE, 278, 'stroke="#fff" stroke-width="1.6"')
    + '<path d="M70 241c6 7 14 9 26 9h152v9H98c-16 0-25-6-28-18z" fill="#fff"/><path d="M246 238c6-3 11 0 9 6l-2 24c0 6-8 7-11 2zM252 249h32c4 0 9 4 10 9 1 7-7 10-12 5-3-4-6-4-10-4h-20z" fill="#fff"/>',
};

const CELL = 320, sheet = Object.assign(document.createElement("canvas"), { width: CELL * ATLAS.columns, height: CELL * ATLAS.rows }), pen = sheet.getContext("2d");
const room = 360 * ATLAS.bleed, edge = (room - 360) / 2;
for (const [i, id] of FLAGS.entries()) {
  const image = new Image();
  image.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="' + CELL + '" height="' + CELL + '" viewBox="' + [-edge, -edge, room, room].join(" ") + '">' + FACES[id] + "</svg>");
  await image.decode();
  pen.drawImage(image, (i % ATLAS.columns) * CELL, Math.floor(i / ATLAS.columns) * CELL);
}
const send = async (name, canvas, ...kind) => fetch("/" + name, { method: "POST", body: await new Promise((done) => canvas.toBlob(done, ...kind)) });
await send("atlas.png", sheet, "image/png");

/* The coins, struck large and scaled down. */
const BIG = 1152, SMALL = 192, big = Object.assign(document.createElement("canvas"), { style: "width:" + BIG + "px;height:" + BIG + "px;display:block" });
document.body.append(big);
const draw = createRenderer(big, 1, 1, [], QUALITY.small);
draw.resize(1); draw.emboss(sheet);
const pose = { yaw: 0, elevation: 0, distance: 9, span: 0.77, x: 0, y: 0, ox: -0.04, oy: 0.05, storm: 0, reach: 0, calm: 1, wipe: 0, floor: -30, lit: 2 };
for (const [i, id] of FLAGS.entries()) {
  const list = new Float32Array(FLAGS.length * FLAG);
  list.set([0, 0, 0, 0.5, 0.5, THICK / 2, 0.5, 1, ...facing(fall(STILL, 1, 0).turn), i, -9, 0, 0]);
  draw.draw({ pose, pieces: new Float32Array(PIECE), pink: 0, slices: [], dust: null, clock: [0, 0, 0, 0], bend: [0, 0], rush: 0, gust: 0, flags: list });
  let from = big;
  for (let size = BIG / 2; size >= SMALL; size = size / 2 < SMALL && size > SMALL ? SMALL : size / 2) {
    const next = Object.assign(document.createElement("canvas"), { width: size, height: size }), brush = next.getContext("2d");
    brush.imageSmoothingQuality = "high"; brush.drawImage(from, 0, 0, size, size); from = next;
    if (size === SMALL) break;
  }
  await send(id + ".webp", from, "image/webp", 0.92);
}
await fetch("/done", { method: "POST" });
</script>`;

const server = createServer(async (request, response) => {
  const name = request.url!.slice(1);
  if (request.method === "POST") {
    const parts: Buffer[] = [];
    for await (const part of request) parts.push(part as Buffer);
    response.end();
    if (name === "done") { chrome.kill(); server.close(); return; }
    const file = Buffer.concat(parts);
    writeFileSync(new URL(name, put), file);
    console.log(name, `${(file.length / 1024).toFixed(1)} KB`);
  } else if (name.endsWith(".ts")) response.setHeader("content-type", "text/javascript").end(stripTypeScriptTypes(readFileSync(new URL(name, root), "utf8")));
  else response.setHeader("content-type", "text/html").end(name ? "" : page);
});
await new Promise<void>((ready) => server.listen(0, "127.0.0.1", ready));
const { port } = server.address() as { port: number };
const chrome = execFile("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", ["--headless=new", "--use-angle=metal", "--enable-gpu", "--enable-logging=stderr", "--window-size=1200,1200", `http://127.0.0.1:${port}/`], (_, __, log) => {
  for (const line of log.split("\n")) if (/CONSOLE/.test(line)) console.error(line);
});
setTimeout(() => { console.error("Nothing came back in time."); chrome.kill(); server.close(); }, 40000).unref();
