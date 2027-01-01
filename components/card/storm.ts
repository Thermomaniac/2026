import { wallVertex } from "../../scene/shaders.ts";
import { noiseFragment, plainForm, stormFragment } from "../../scene/storm.ts";

/** How the card looks at the storm: the middle of the picture and its size, in the units of the stage. */
export const VIEW = { yaw: 0.15, elevation: 0.09, distance: 8.5, y: 1.72, wide: 3.72, tall: 4.12 };
/** The moment the still picture was taken at. The moving storm starts from the same one, so the swap does not show. */
export const START_CLOCK = 40;

export type LiveStorm = {
  canvas: HTMLCanvasElement;
  /** Walks one frame through the air. `share` is how much of it goes over the frames before. */
  draw(clock: number, rush: number, share: number): void;
  resize(width: number, height: number): void;
  form(pixels: Uint8Array, width: number, height: number): void;
  stop(): void;
};

/** The storm of the opening on a small see-through canvas of its own. Gives nothing where the graphics chip cannot do it. */
export async function openStorm(steps: number, grain: number): Promise<LiveStorm | null> {
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, preserveDrawingBuffer: true });
  if (!gl) return null;
  const build = (fragment: string) => {
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, wallVertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source); gl.compileShader(shader); gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    return program;
  };
  const noise = build(noiseFragment), storm = build(stormFragment(steps));
  // Asking for the result too early would freeze the page until the shader is built.
  const side = gl.getExtension("KHR_parallel_shader_compile");
  const built = (p: WebGLProgram) => gl.isContextLost() || !side || gl.getProgramParameter(p, side.COMPLETION_STATUS_KHR) as boolean;
  while (!built(noise) || !built(storm)) await new Promise((next) => setTimeout(next, 40));
  const stop = () => gl.getExtension("WEBGL_lose_context")?.loseContext();
  if (![noise, storm].every((p) => gl.getProgramParameter(p, gl.LINK_STATUS))) { stop(); return null; }

  const texture = (unit: number, target: number, wrap: number) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    const made = gl.createTexture();
    gl.bindTexture(target, made);
    for (const name of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(target, name, gl.LINEAR);
    for (const name of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(target, name, wrap);
    return made;
  };
  gl.bindVertexArray(gl.createVertexArray());
  const block = texture(0, gl.TEXTURE_3D, gl.REPEAT);
  gl.texStorage3D(gl.TEXTURE_3D, 1, gl.RGBA8, grain, grain, grain);
  gl.useProgram(noise);
  gl.uniform2f(gl.getUniformLocation(noise, "screen"), grain, grain);
  gl.viewport(0, 0, grain, grain);
  const pen = gl.createFramebuffer(), slice = gl.getUniformLocation(noise, "slice");
  gl.bindFramebuffer(gl.FRAMEBUFFER, pen);
  gl.bindTexture(gl.TEXTURE_3D, null);
  for (let z = 0; z < grain; z++) {
    gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, block, 0, z);
    gl.uniform1f(slice, (z + 0.5) / grain);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  gl.bindTexture(gl.TEXTURE_3D, block);
  gl.deleteFramebuffer(pen);

  texture(1, gl.TEXTURE_2D, gl.CLAMP_TO_EDGE);
  const form = (pixels: Uint8Array, width: number, height: number) => {
    gl.activeTexture(gl.TEXTURE1);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, width, height, 0, gl.RED, gl.UNSIGNED_BYTE, pixels);
  };
  form(plainForm(), 320, 128);

  gl.useProgram(storm);
  const at = (name: string) => gl.getUniformLocation(storm, name), screen = at("screen"), time = at("clock"), state = at("state"), roll = at("roll");
  gl.uniform1i(at("noise"), 0); gl.uniform1i(at("form"), 1);
  gl.uniform3f(at("aim"), VIEW.yaw, VIEW.elevation, VIEW.distance);
  gl.uniform2f(at("target"), 0, VIEW.y);
  gl.uniform4f(at("view"), 2 / VIEW.wide, 2 / VIEW.tall, 0, 0);
  gl.uniform2f(at("bend"), 0, 0);
  const TAU = Math.PI * 2;
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA);
  let turn = 0;
  return {
    canvas, form, stop,
    resize(width, height) {
      canvas.width = width; canvas.height = height;
      gl.viewport(0, 0, width, height);
      gl.uniform2f(screen, width, height);
    },
    draw(clock, rush, share) {
      turn = (turn + 1) % 64;
      gl.uniform4f(time, clock, (clock * 1.15) % TAU, (clock * 0.72) % TAU, (clock * 0.4) % TAU);
      gl.uniform4f(state, 1, 1, 0, rush);
      gl.uniform3f(roll, ((turn * 0.7549) % 1) - 0.5, ((turn * 0.5698) % 1) - 0.5, turn * 5.588);
      gl.blendColor(0, 0, 0, share);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}

/** The sculpted form of the funnel, the same small map the opening uses. */
export async function sculpt(storm: LiveStorm) {
  const response = await fetch("/storm.png");
  if (!response.ok) return;
  const image = await createImageBitmap(await response.blob(), { colorSpaceConversion: "none" });
  const page = Object.assign(document.createElement("canvas"), { width: image.width, height: image.height }).getContext("2d")!;
  page.drawImage(image, 0, 0);
  const { data } = page.getImageData(0, 0, image.width, image.height);
  storm.form(Uint8Array.from({ length: image.width * image.height }, (_, i) => data[i * 4]!), image.width, image.height);
}
