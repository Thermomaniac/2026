/**
 * Bakes storm.webp, the still storm of the card: the storm of the opening, large, see-through and free of grain.
 * Run with the dev server up: `node components/card/bake.ts [http://localhost:3026]`. It needs Google Chrome.
 */
import { spawn } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { START_CLOCK, VIEW } from "./storm.ts";
import { wallVertex } from "../../scene/shaders.ts";
import { noiseFragment, plainForm, stormFragment } from "../../scene/storm.ts";

const site = process.argv[2] ?? "http://localhost:3026", STEPS = 220, FRAMES = 48, HEIGHT = 1700, WIDTH = Math.round((HEIGHT * VIEW.wide) / VIEW.tall);
const code = stripTypeScriptTypes(readFileSync(new URL("./storm.ts", import.meta.url), "utf8")).replace(/^import .*$/gm, "").replace(/^export /gm, "");
const job = `(async () => {
  const wallVertex = ${JSON.stringify(wallVertex)}, noiseFragment = ${JSON.stringify(noiseFragment)}, stormFragment = () => ${JSON.stringify(stormFragment(STEPS))}, plainForm = ${plainForm.toString().replace(/funnel\(h\)/g, "0.6")};
  ${code}
  const storm = await openStorm(${STEPS}, 128);
  await sculpt(storm);
  storm.resize(${WIDTH}, ${HEIGHT});
  // Averaged in numbers finer than a screen can show, or the soft edges would come out in steps.
  const sum = new Float32Array(${WIDTH * HEIGHT * 4}), one = new Uint8Array(sum.length), gl = storm.canvas.getContext("webgl2");
  for (let i = 0; i < ${FRAMES}; i++) { storm.draw(${START_CLOCK}, 0, 1); gl.readPixels(0, 0, ${WIDTH}, ${HEIGHT}, gl.RGBA, gl.UNSIGNED_BYTE, one); for (let k = 0; k < sum.length; k++) sum[k] += one[k]; await new Promise((r) => setTimeout(r)); }
  // The dust ends on the floor in fine stripes, so its last rows are smoothed from top to bottom, more the lower they are.
  const rows = ${WIDTH} * 4, floor = Math.round(${HEIGHT} * 0.2), flat = sum.slice(0, rows * (floor + 40));
  for (let y = 0; y < floor; y++) {
    const r = Math.round(5 * Math.max(0, 1 - (y / floor) * 2.5));
    for (let i = 0; i < rows; i++) { let all = 0, n = 0; for (let k = Math.max(0, y - r); k <= y + r; k++) { all += flat[k * rows + i]; n++; } sum[y * rows + i] = all / n; }
  }
  const picture = new ImageData(${WIDTH}, ${HEIGHT});
  for (let y = 0; y < ${HEIGHT}; y++) for (let x = 0; x < ${WIDTH}; x++) {
    const from = ((${HEIGHT} - 1 - y) * ${WIDTH} + x) * 4, to = (y * ${WIDTH} + x) * 4, a = sum[from + 3];
    if (a < ${FRAMES} * 1.5) continue;
    for (let k = 0; k < 3; k++) picture.data[to + k] = (sum[from + k] / a) * 255;
    picture.data[to + 3] = a / ${FRAMES};
  }
  const page = Object.assign(document.createElement("canvas"), { width: ${WIDTH}, height: ${HEIGHT} });
  page.getContext("2d").putImageData(picture, 0, 0);
  return page.toDataURL("image/webp", 0.82).split(",")[1];
})()`;

const profile = mkdtempSync(join(tmpdir(), "bake-"));
const chrome = spawn("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "--use-angle=metal", "--enable-gpu", "--no-first-run", `${site}/sources`]);
try {
  const port = await new Promise<string>((done, fail) => { let said = ""; chrome.stderr.on("data", (d) => { said += d; const m = said.match(/ws:\/\/[^:]+:(\d+)/); if (m) done(m[1]!); }); setTimeout(() => fail(new Error(said)), 20_000); });
  await new Promise((next) => setTimeout(next, 2500));
  const tabs = await (await fetch(`http://127.0.0.1:${port}/json`)).json() as { type: string; webSocketDebuggerUrl: string }[];
  const line = new WebSocket(tabs.find((t) => t.type === "page")!.webSocketDebuggerUrl);
  await new Promise((open) => { line.onopen = open; });
  const answer = await new Promise<{ result: { result: { value?: string }; exceptionDetails?: { exception?: { description?: string } } } }>((done) => {
    line.onmessage = (e) => done(JSON.parse(String(e.data)));
    line.send(JSON.stringify({ id: 1, method: "Runtime.evaluate", params: { expression: job, awaitPromise: true, returnByValue: true } }));
  });
  const made = answer.result.result.value;
  if (!made) throw new Error(answer.result.exceptionDetails?.exception?.description ?? "Nothing came back.");
  const file = Buffer.from(made, "base64");
  writeFileSync(new URL("./storm.webp", import.meta.url), file);
  console.log(`storm.webp ${WIDTH}x${HEIGHT}, ${Math.round(file.length / 1024)} KB`);
  line.close();
} finally {
  chrome.kill();
  setTimeout(() => rmSync(profile, { recursive: true, force: true, maxRetries: 5 }), 800);
}
