import { DISH, FLAG, FLAGS, flagFragment, flagShadeFragment, flagShadeVertex, flagVertex } from "./flags.ts";
import { PIECE, unitOf, type Pose, type Slice } from "./journey.ts";
import { pieceMesh, sliceMesh, type Mesh } from "./meshes.ts";
import * as glsl from "./shaders.ts";
import { CORNER, STATE, type YearMesh } from "./shred.ts";
import { noiseFragment, plainForm, spine, spreadFragment, stormFragment } from "./storm.ts";
import { GRAIN } from "./vortex.ts";

/** What the chip is asked to do. `lamp` is the share of the screen's width and height that the storm's soft light is worked out at. */
export type Quality = { steps: number; lamp: number; noise: number; sides: number; taps: number; shade: number };
export const QUALITY = {
  large: { steps: 84, lamp: 0.17, noise: 128, sides: 64, taps: 12, shade: 2048 },
  small: { steps: 60, lamp: 0.2, noise: 64, sides: 40, taps: 7, shade: 1024 },
} satisfies Record<string, Quality>;

export type Moment = {
  pose: Pose;
  pieces: Float32Array;
  /** How much of the ground is blush, 0 to 1. */
  pink: number;
  slices: (Slice & { glow: number })[];
  dust: Float32Array | null;
  /** Time in the wind, and how far each layer of the storm has turned. */
  clock: [time: number, core: number, ribbons: number, skirt: number];
  bend: [x: number, z: number];
  /** Extra speed, 0 to 1. The funnel tightens with it. */
  rush: number;
  /** Strength of the dust, 0 to 1. */
  gust: number;
  /** How far the dust round the foot drags behind a storm that is being moved. */
  trail?: [x: number, z: number];
  /** The digits of the cover, while they are in view. */
  year?: YearMoment | null;
  /** The flag coins, while any of them is in view. See FLAG in flags.ts. */
  flags?: Float32Array | null;
};
export type YearMoment = {
  /** Four numbers per digit: left, top and height in page pixels; then shift, cosine and sine; then its place in the print and the columns it has there. */
  boxes: Float32Array; turns: Float32Array; cuts: Float32Array;
  /** The light on the digits: its place, its strength and the width of a digit. See shine.ts. */
  gloss: [number, number, number];
  /** Page size, print pixels per page pixel, and how far the digits stand in front of the storm's axis. */
  paper: [number, number, number, number];
  /** See STATE in shred.ts. `changed` is whether it has to be sent again. */
  state: Float32Array;
  changed: boolean;
  flying: number[];
  /** Whether any piece is still in place. */
  standing: boolean;
  beat: number;
  ink: [number, number, number];
};
export type StageRenderer = {
  draw(moment: Moment): void;
  /** Screen scale and offset for a pose, in the -1 to 1 space of the graphics chip. */
  view(pose: Pose): [number, number, number, number];
  /** Pixels per CSS pixel. The storm always has all of them. */
  resize(ratio: number): void;
  /** Saves work on a slow chip, 0 (nothing) to 2: longer steps through the storm, then a new storm every second frame. Never fewer pixels. */
  spare(level: number): void;
  /** Swaps in the sculpted form of the funnel. */
  form(pixels: Uint8Array, width: number, height: number): void;
  /** Takes the pieces of the year and a white on black print of its digits at screen size. Either can come alone. */
  engrave(mesh: YearMesh | null, print: HTMLCanvasElement | null): void;
  /** Takes the faces of the flag coins. */
  emboss(faces: ImageBitmap | HTMLCanvasElement): void;
  dispose(): void;
};

type Program = { program: WebGLProgram; at(name: string): WebGLUniformLocation | null };

/** Draws one moment when asked. Nothing runs while the page is still. */
export function createRenderer(canvas: HTMLCanvasElement, count: number, grains: number, slices: { from: number; to: number }[], quality: Quality): StageRenderer | null {
  const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: true, powerPreference: "high-performance" });
  if (!gl) return null;

  // Every shader is sent first and checked after, so the browser can compile them side by side.
  const sent: (() => void)[] = [];
  const build = (vertex: string, fragment: string): Program => {
    const program = gl.createProgram(), parts = ([[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const).map(([type, source]) => {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source); gl.compileShader(shader); gl.attachShader(program, shader);
      return shader;
    });
    gl.linkProgram(program);
    sent.push(() => {
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(parts.map((p) => gl.getShaderInfoLog(p)).find(Boolean) ?? gl.getProgramInfoLog(program) ?? "A shader did not build.");
    });
    const names = new Map<string, WebGLUniformLocation | null>();
    return { program, at: (name) => { if (!names.has(name)) names.set(name, gl.getUniformLocation(program, name)); return names.get(name)!; } };
  };

  const programs = {
    noise: build(glsl.wallVertex, noiseFragment),
    lamp: build(glsl.wallVertex, stormFragment(quality.steps, "lamp")),
    spread: build(glsl.wallVertex, spreadFragment),
    storm: build(glsl.wallVertex, stormFragment(quality.steps, "air")),
    lay: build(glsl.wallVertex, glsl.layFragment),
    floor: build(glsl.floorVertex, glsl.floorFragment(quality.taps, spine)),
    piece: build(glsl.pieceVertex, glsl.pieceFragment(quality.taps)),
    pie: build(glsl.pieVertex, glsl.pieceFragment(quality.taps)),
    pieceShade: build(glsl.pieceShadowVertex, glsl.emptyFragment),
    pieShade: build(glsl.pieShadowVertex, glsl.pieShadowFragment),
    dust: build(glsl.dustVertex(spine), glsl.dustFragment),
    flag: build(flagVertex, flagFragment),
    flagShade: build(flagShadeVertex, flagShadeFragment),
    year: build(glsl.yearVertex(spine), glsl.yearFragment),
  };
  for (const check of sent) check();

  /* Textures. Each has its own unit for good, so nothing is bound twice. */
  const UNIT = { noise: 0, form: 1, color: 2, depth: 3, shade: 4, raw: 5, lamp: 6, lampRaw: 7, print: 8, broken: 9, flags: 10 };
  const texture = (unit: number, target: number, filter: number, wrap: number) => {
    const made = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(target, made);
    gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, filter); gl.texParameteri(target, gl.TEXTURE_MAG_FILTER, filter);
    for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(target, side, wrap);
    return made;
  };
  const noise = texture(UNIT.noise, gl.TEXTURE_3D, gl.LINEAR, gl.REPEAT);
  gl.texStorage3D(gl.TEXTURE_3D, 1, gl.RGBA8, quality.noise, quality.noise, quality.noise);

  texture(UNIT.form, gl.TEXTURE_2D, gl.LINEAR, gl.CLAMP_TO_EDGE);
  const form = (pixels: Uint8Array, width: number, height: number) => {
    gl.activeTexture(gl.TEXTURE0 + UNIT.form);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, width, height, 0, gl.RED, gl.UNSIGNED_BYTE, pixels);
  };
  form(plainForm(), 320, 128);

  const stormColor = texture(UNIT.color, gl.TEXTURE_2D, gl.LINEAR, gl.CLAMP_TO_EDGE), stormDepth = texture(UNIT.depth, gl.TEXTURE_2D, gl.LINEAR, gl.CLAMP_TO_EDGE);
  const lampColor = texture(UNIT.lamp, gl.TEXTURE_2D, gl.LINEAR, gl.CLAMP_TO_EDGE), lampRaw = texture(UNIT.lampRaw, gl.TEXTURE_2D, gl.NEAREST, gl.CLAMP_TO_EDGE);
  const stormBuffer = gl.createFramebuffer(), lampBuffer = gl.createFramebuffer(), spreadBuffer = gl.createFramebuffer();

  const shade = texture(UNIT.shade, gl.TEXTURE_2D, gl.LINEAR, gl.CLAMP_TO_EDGE);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, quality.shade, quality.shade);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
  gl.activeTexture(gl.TEXTURE0 + UNIT.raw); gl.bindTexture(gl.TEXTURE_2D, shade);
  const plain = gl.createSampler();
  gl.samplerParameteri(plain, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.samplerParameteri(plain, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.samplerParameteri(plain, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.samplerParameteri(plain, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.bindSampler(UNIT.raw, plain);
  const shadeBuffer = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, shadeBuffer);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shade, 0);

  for (const { program, at } of Object.values(programs)) {
    gl.useProgram(program);
    for (const [name, unit] of [["noise", UNIT.noise], ["form", UNIT.form], ["stormColor", UNIT.color], ["stormDepth", UNIT.depth], ["shade", UNIT.shade], ["shadeRaw", UNIT.raw], ["lamp", UNIT.lamp], ["lampRaw", UNIT.lampRaw], ["print", UNIT.print], ["broken", UNIT.broken], ["flags", UNIT.flags]] as const) {
      const where = at(name);
      if (where) gl.uniform1i(where, unit);
    }
  }

  const nothing = gl.createVertexArray();
  const cover = () => { gl.bindVertexArray(nothing); gl.drawArrays(gl.TRIANGLES, 0, 3); };

  // The noise is drawn once, a slice at a time.
  gl.useProgram(programs.noise.program);
  gl.uniform2f(programs.noise.at("screen"), quality.noise, quality.noise);
  gl.viewport(0, 0, quality.noise, quality.noise);
  const pen = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, pen);
  // A texture must not be read and drawn at once, so another one stands in on its unit.
  gl.activeTexture(gl.TEXTURE0 + UNIT.noise); gl.bindTexture(gl.TEXTURE_3D, null);
  for (let z = 0; z < quality.noise; z++) {
    gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, noise, 0, z);
    gl.uniform1f(programs.noise.at("slice"), (z + 0.5) / quality.noise);
    cover();
  }
  gl.bindTexture(gl.TEXTURE_3D, noise);
  gl.deleteFramebuffer(pen);

  /* Shapes. */
  const upload = ({ data, indices, groups }: Mesh) => {
    const vao = gl.createVertexArray(), stride = groups.reduce((a, b) => a + b, 0) * 4;
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
    let offset = 0;
    groups.forEach((size, slot) => { gl.enableVertexAttribArray(slot); gl.vertexAttribPointer(slot, size, gl.FLOAT, false, stride, offset); offset += size * 4; });
    return { vao, count: indices.length };
  };
  const instances = (vao: WebGLVertexArrayObject | null, each: number, total: number, first: number) => {
    const buffer = gl.createBuffer();
    gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferData(gl.ARRAY_BUFFER, total * each * 4, gl.DYNAMIC_DRAW);
    for (let k = 0; k < each / 4; k++) { gl.enableVertexAttribArray(first + k); gl.vertexAttribPointer(first + k, 4, gl.FLOAT, false, each * 4, k * 16); gl.vertexAttribDivisor(first + k, 1); }
    return buffer;
  };
  const piece = upload(pieceMesh(quality.sides)), wedges = slices.map(({ from, to }) => upload(sliceMesh(from, to)));
  const pieceList = instances(piece.vao, PIECE, count, 3);
  const dustVao = gl.createVertexArray(), dustList = instances(dustVao, GRAIN, grains, 0);

  /* The flags: the same coin with a narrower rim, and a list of their own. */
  const flag = upload(pieceMesh(64, DISH)), flagList = instances(flag.vao, FLAG, FLAGS.length, 3);
  let embossed = false;
  const emboss = (faces: ImageBitmap | HTMLCanvasElement) => {
    if (!embossed) texture(UNIT.flags, gl.TEXTURE_2D, gl.LINEAR, gl.CLAMP_TO_EDGE); else gl.activeTexture(gl.TEXTURE0 + UNIT.flags);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, faces);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    // Past this size a pixel would reach into the next picture.
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, 3);
    gl.generateMipmap(gl.TEXTURE_2D);
    embossed = true;
  };

  /* The year. Everything is sent once, and only the state of the pieces changes. */
  const ROW = 64;
  let year: { mesh: YearMesh; still: WebGLVertexArrayObject; loose: WebGLVertexArrayObject; rows: number; pad: Float32Array; buffers: WebGLBuffer[]; state: WebGLTexture } | null = null, print: WebGLTexture | null = null;
  const engrave = (mesh: YearMesh | null, picture: HTMLCanvasElement | null) => {
    if (picture) {
      if (!print) print = texture(UNIT.print, gl.TEXTURE_2D, gl.LINEAR, gl.CLAMP_TO_EDGE); else { gl.activeTexture(gl.TEXTURE0 + UNIT.print); gl.bindTexture(gl.TEXTURE_2D, print); }
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, picture);
    }
    if (!mesh) return;
    if (year) { gl.deleteVertexArray(year.still); gl.deleteVertexArray(year.loose); year.buffers.forEach((b) => gl.deleteBuffer(b)); gl.deleteTexture(year.state); }
    const corners = gl.createBuffer(), lists = [gl.createBuffer(), gl.createBuffer()];
    gl.bindBuffer(gl.ARRAY_BUFFER, corners); gl.bufferData(gl.ARRAY_BUFFER, mesh.data, gl.STATIC_DRAW);
    const [still, loose] = lists.map((list, i) => {
      const vao = gl.createVertexArray();
      gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, corners); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, list);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, i ? mesh.parts : mesh.fronts, gl.STATIC_DRAW);
      for (let k = 0; k < CORNER / 4; k++) { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, 4, gl.FLOAT, false, CORNER * 4, k * 16); }
      return vao;
    }) as [WebGLVertexArrayObject, WebGLVertexArrayObject];
    const rows = Math.ceil(mesh.spans.length / ROW), state = texture(UNIT.broken, gl.TEXTURE_2D, gl.NEAREST, gl.CLAMP_TO_EDGE);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, ROW, rows);
    year = { mesh, still, loose, rows, pad: new Float32Array(ROW * rows * STATE), buffers: [corners, ...lists], state };
  };
  /** Before the picture is begun: sending anything halfway makes the chip put the picture down and pick it up again. */
  const sendYear = (y: YearMoment) => {
    if (!year) return;
    year.pad.set(y.state);
    gl.activeTexture(gl.TEXTURE0 + UNIT.broken); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, ROW, year.rows, gl.RGBA, gl.FLOAT, year.pad);
  };
  const drawYear = (y: YearMoment, p: Pose, clock: number, bend: [number, number]) => {
    if (!year || !print || (!y.standing && !y.flying.length)) return;
    const { mesh } = year, { at } = programs.year;
    gl.enable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.CULL_FACE);
    use(programs.year, p);
    gl.uniform4fv(at("boxes"), y.boxes); gl.uniform4fv(at("turns"), y.turns); gl.uniform4fv(at("cuts"), y.cuts); gl.uniform4f(at("paper"), ...y.paper);
    gl.uniform4f(at("wind"), clock, bend[0], bend[1], y.beat); gl.uniform3f(at("inkTone"), ...y.ink); gl.uniform3f(at("gloss"), ...y.gloss);
    // Digits may touch, and they all stand at one depth, so a later one also draws over the soft rim of the one before.
    if (y.standing) { gl.depthFunc(gl.LEQUAL); gl.uniform1f(at("loose_"), 0); gl.bindVertexArray(year.still); gl.drawElements(gl.TRIANGLES, mesh.fronts.length, gl.UNSIGNED_INT, 0); gl.depthFunc(gl.LESS); }
    if (!y.flying.length) return;
    gl.uniform1f(at("loose_"), 1); gl.bindVertexArray(year.loose);
    // One stretch of the list per digit. The few in it that do not fly are skipped by the shader.
    const reach = new Map<number, { from: number; to: number }>();
    for (const i of y.flying) {
      const { from, to, digit } = mesh.spans[i]!, all = reach.get(digit);
      if (!all) reach.set(digit, { from, to }); else { all.from = Math.min(all.from, from); all.to = Math.max(all.to, to); }
    }
    for (const { from, to } of reach.values()) gl.drawElements(gl.TRIANGLES, to - from, gl.UNSIGNED_INT, from * 4);
  };

  let stood = 0;
  let lampWidth = 1, lampHeight = 1, spared = 0, turn = 0, walks = 0, fresh = true, sized = false;
  const view = (p: Pose): [number, number, number, number] => {
    const { width, height } = canvas, unit = unitOf(width, height);
    return [(2 / p.span) * (unit / width), (2 / p.span) * (unit / height), p.ox, p.oy];
  };
  const use = ({ program, at }: Program, p: Pose) => {
    gl.useProgram(program);
    gl.uniform3f(at("aim"), p.yaw, p.elevation, p.distance);
    gl.uniform2f(at("target"), p.x, p.y);
    gl.uniform4fv(at("view"), view(p));
    gl.uniform2f(at("screen"), canvas.width, canvas.height);
    gl.uniform1f(at("stormy"), p.storm);
    gl.uniform1f(at("ground"), p.floor);
    // The lit part of the set is centred between the floor and the middle of the picture.
    gl.uniform4f(at("lit"), 0, (p.floor - p.y) * 0.35, 0, p.lit);
  };

  return {
    view, form, engrave, emboss,
    spare(level) { spared = level; },
    resize(ratio) {
      const width = Math.max(1, Math.round(canvas.clientWidth * ratio)), height = Math.max(1, Math.round(canvas.clientHeight * ratio));
      // Setting a size clears the picture, even when it is the same size.
      if (sized && canvas.width === width && canvas.height === height) return;
      sized = true;
      canvas.width = width; canvas.height = height;
      lampWidth = Math.ceil(width * quality.lamp); lampHeight = Math.ceil(height * quality.lamp);
      const room = (buffer: WebGLFramebuffer, slot: number, unit: number, target: WebGLTexture, w: number, h: number) => {
        gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
        gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, target);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + slot, gl.TEXTURE_2D, target, 0);
      };
      room(lampBuffer, 0, UNIT.lampRaw, lampRaw, lampWidth, lampHeight);
      room(spreadBuffer, 0, UNIT.lamp, lampColor, lampWidth, lampHeight);
      room(stormBuffer, 0, UNIT.color, stormColor, width, height);
      room(stormBuffer, 1, UNIT.depth, stormDepth, width, height);
      gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
      fresh = true;
    },
    draw({ pose: p, pieces, pink, slices: pie, dust, clock, bend, rush, gust, trail = [0, 0], year: digits, flags }) {
      const stormy = p.storm > 0.01, dark = Math.min(1, Math.max(0, p.wipe)) - Math.min(1, Math.max(0, p.wipe - 1));
      gl.bindBuffer(gl.ARRAY_BUFFER, pieceList); gl.bufferSubData(gl.ARRAY_BUFFER, 0, pieces);
      if (digits?.changed) sendYear(digits);
      let shown = count;
      while (shown && pieces[(shown - 1) * PIECE + 3]! < 1e-4) shown--;
      const drawPieces = () => { gl.bindVertexArray(piece.vao); gl.drawElementsInstanced(gl.TRIANGLES, piece.count, gl.UNSIGNED_INT, 0, shown); };
      const drawPie = ({ at }: Program, which: (s: Slice) => boolean = () => true) => pie.forEach((s, i) => {
        if (s.rise < 0.004 || s.solid < 0.003 || !which(s)) return;
        // The 2025 twin is the last slice, and borrows the shape of the slice it is a twin of.
        const wedge = wedges[i] ?? wedges[slices.findIndex((w) => Math.abs(w.from - s.from) < 1e-6)]!;
        gl.uniform4f(at("where"), s.x, s.y, s.z, s.size); gl.uniform2f(at("rise"), s.rise, s.solid); gl.uniform1f(at("solid"), s.solid);
        gl.uniform4f(at("pieTone"), ...s.tone, s.glow);
        gl.bindVertexArray(wedge.vao); gl.drawElements(gl.TRIANGLES, wedge.count, gl.UNSIGNED_INT, 0);
      });
      const whole = (s: Slice) => s.solid >= 1, fading = (s: Slice) => s.solid < 1;

      // Shadow map.
      gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT);
      gl.activeTexture(gl.TEXTURE0 + UNIT.shade); gl.bindTexture(gl.TEXTURE_2D, null);
      gl.activeTexture(gl.TEXTURE0 + UNIT.raw); gl.bindTexture(gl.TEXTURE_2D, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, shadeBuffer); gl.viewport(0, 0, quality.shade, quality.shade);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      use(programs.pieceShade, p); drawPieces();
      if (pie.length) { use(programs.pieShade, p); drawPie(programs.pieShade); }
      gl.bindTexture(gl.TEXTURE_2D, shade); gl.activeTexture(gl.TEXTURE0 + UNIT.shade); gl.bindTexture(gl.TEXTURE_2D, shade);

      // The storm: first its soft light, small, then its air with every pixel of the screen.
      gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.depthMask(false);
      turn++;
      // The soft light says where the air begins, so a storm that is being moved needs it anew.
      if (Math.abs(p.ox - stood) * canvas.width > 8) fresh = true;
      stood = p.ox;
      if (stormy && (fresh || spared < 2 || turn % 2)) {
        const walk = (program: Program, buffer: WebGLFramebuffer, width: number, height: number) => {
          const { at } = program;
          gl.bindFramebuffer(gl.FRAMEBUFFER, buffer); gl.viewport(0, 0, width, height);
          use(program, p);
          gl.uniform2f(at("screen"), width, height); // While the storm thins out and the camera flies through it, longer steps cannot be told apart.
          gl.uniform1f(at("stride"), Math.max(spared ? 1.5 : 1.25, Math.min(2.6, 1 + (1 - p.storm) * 7)));
          gl.uniform4f(at("clock"), ...clock); gl.uniform4f(at("state"), p.storm, p.reach, p.calm, rush); gl.uniform2f(at("bend"), ...bend); gl.uniform2f(at("trail"), ...trail);
          cover();
        };
        // A texture must not be read and drawn at once.
        const bind = (unit: number, target: WebGLTexture | null) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, target); };
        // The soft light hardly changes from one frame to the next, so every second one will do.
        if (fresh || walks++ % 2) {
          bind(UNIT.lampRaw, null); walk(programs.lamp, lampBuffer, lampWidth, lampHeight); bind(UNIT.lampRaw, lampRaw);
          bind(UNIT.lamp, null); walk(programs.spread, spreadBuffer, lampWidth, lampHeight); bind(UNIT.lamp, lampColor);
        }
        bind(UNIT.color, null); bind(UNIT.depth, null);
        walk(programs.storm, stormBuffer, canvas.width, canvas.height);
        bind(UNIT.color, stormColor); bind(UNIT.depth, stormDepth);
      }
      fresh = !stormy;

      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height);
      gl.depthMask(true); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.depthMask(false);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      use(programs.floor, p);
      gl.uniform4f(programs.floor.at("aim2"), p.yaw, p.reach, clock[0], 0); gl.uniform1f(programs.floor.at("dark"), dark); gl.uniform1f(programs.floor.at("blush"), pink);
      gl.bindVertexArray(nothing); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      if (stormy) { use(programs.lay, p); cover(); }

      gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK);
      use(programs.piece, p); gl.uniform1f(programs.piece.at("blush"), pink); gl.uniform1f(programs.piece.at("solid"), 1); drawPieces();
      if (pie.length) { use(programs.pie, p); gl.uniform1f(programs.pie.at("blush"), pink); drawPie(programs.pie, whole); }
      if (pie.some(fading)) {
        // Depth first, then colour only on the nearest faces. The slices fade as one body, whatever order they are drawn in.
        gl.colorMask(false, false, false, false); drawPie(programs.pie, fading); gl.colorMask(true, true, true, true);
        gl.enable(gl.BLEND); gl.depthMask(false); gl.depthFunc(gl.LEQUAL);
        drawPie(programs.pie, fading);
        gl.disable(gl.BLEND); gl.depthMask(true); gl.depthFunc(gl.LESS);
      }

      if (flags && embossed) {
        gl.bindBuffer(gl.ARRAY_BUFFER, flagList); gl.bufferSubData(gl.ARRAY_BUFFER, 0, flags);
        gl.bindVertexArray(flag.vao);
        gl.enable(gl.BLEND); gl.depthMask(false); gl.disable(gl.CULL_FACE);
        use(programs.flagShade, p); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, FLAGS.length);
        gl.disable(gl.BLEND); gl.depthMask(true); gl.enable(gl.CULL_FACE);
        use(programs.flag, p); gl.drawElementsInstanced(gl.TRIANGLES, flag.count, gl.UNSIGNED_INT, 0, FLAGS.length);
      }

      if (digits) drawYear(digits, p, clock[0], bend);

      if (dust && gust > 0.01) {
        gl.bindBuffer(gl.ARRAY_BUFFER, dustList); gl.bufferSubData(gl.ARRAY_BUFFER, 0, dust);
        gl.enable(gl.BLEND); gl.depthMask(false); gl.disable(gl.CULL_FACE);
        use(programs.dust, p);
        gl.uniform4f(programs.dust.at("wind"), clock[0], bend[0], bend[1], gust); gl.uniform2f(programs.dust.at("trail"), ...trail); gl.uniform1f(programs.dust.at("dark"), dark);
        gl.bindVertexArray(dustVao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, grains);
      }
    },
    dispose() { gl.getExtension("WEBGL_lose_context")?.loseContext(); },
  };
}
