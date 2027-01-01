import type { StageData } from "@/lib/stage-data";
import { camera, darkAt, END, GLOW, gust, landedAt, look, moveEntered, PIE, PIECE, pieces as buildPieces, pinkAt, poseAt, SCENES, SCREENS, START, surfaceAt, type Chart, type Kind, type Meaning, type Pose, type Scene, type Track } from "@/scene/journey";
import { createRenderer, QUALITY } from "@/scene/renderer";
import type { Vortex } from "@/scene/vortex";
import { createFlags } from "./flags";
import { listenForPresses } from "./press";
import { sound, stormForce } from "./sound";
import { createRip } from "./rip";
import { createYear } from "./year";

/** What the reader is pointing at or has read out, sent as a "piece" event on the document. Coins say which chart they are in. x and y are screen pixels. */
export type PieceDetail = { kind: Kind; chart?: Chart; index: number; x: number; y: number } | null;
/** Sent to the scene as a "read" event on the document. The piece stays lifted and lit until null. Coins mean the chart that stands there now. */
export type ReadDetail = { kind: Kind; index: number } | null;

const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const smooth = (v: number) => v * v * (3 - 2 * v);
const all = <T extends HTMLElement>(selector: string) => [...document.querySelectorAll<T>(selector)];

export const isSmall = () => matchMedia("(max-width: 720px)").matches;
export const GRAINS = { large: 1500, small: 550 };

/**
 * Plays the page. Scroll sets the time, the time sets the camera, and words, labels and
 * 3D all read from that one clock. It draws only while something is moving.
 */
export function startStage(canvas: HTMLCanvasElement, vortex: Vortex, data: StageData, lost: () => void): (() => void) | null {
  const small = isSmall(), quality = small ? QUALITY.small : QUALITY.large, root = document.documentElement;
  // The same condition as the layout, so words and objects always agree.
  const landscape = matchMedia("(min-width: 721px) and (min-aspect-ratio: 1/1)");
  let wide = landscape.matches, cast = buildPieces(data, wide), track: Track = camera(wide);
  const wedges = cast.slices(START.jobs + 1.2).slice(0, data.reasons.length);
  const missing = SCENES.filter((name) => !document.querySelector(`[data-scene="${name}"]`));
  if (missing.length) { console.warn(`No section for ${missing.join(", ")}, so the stage stays off.`); return null; }
  const renderer = createRenderer(canvas, cast.count, small ? GRAINS.small : GRAINS.large, wedges, quality);
  if (!renderer) return null;

  const sections = SCENES.map((name) => ({ name, node: document.querySelector<HTMLElement>(`[data-scene="${name}"]`)! }));
  const grabbed = [sections[0]!.node, sections.at(-1)!.node], touch = grabbed.map((n) => n.style.touchAction);
  const turn = document.querySelector<HTMLInputElement>("[data-turn]");
  const beats = all("[data-beat]").map((node) => {
    const [a = 0, b = 0, c = 99, d = 100] = node.dataset.beat!.split(" ").map(Number);
    return { node, scene: node.closest<HTMLElement>("[data-scene]")!.dataset.scene as Scene, a, b, c, d, last: "" };
  });
  const labels = all("[data-at]").map((node) => ({ node, name: node.dataset.at!, beat: beats.find((b) => b.node.contains(node)) }));
  const rail = Object.fromEntries(all("[data-rail]").map((node) => [node.dataset.rail!, node]));

  let tops: { top: number; screen: number }[] = [];
  /** Scrolled past this, the page after the story hides the whole canvas. */
  let covered = Infinity;
  let width = 0, height = 0, frame = 0, before = 0, late = 0, level = 0;
  let cut = false, landed = false, goal = 0, now = 0, intro = 1, pace = 0;
  let formed = false; const began = performance.now();
  let clock = 40, push = 0, lean = 0, bendX = 0;
  const pointer = { x: 0, y: 0, sx: 0, sy: 0, over: 0, near: 0, free: true };
  let waveAt = -1, waveX = 0, waveY = 0;
  let list = new Float32Array(cast.count * PIECE);
  // One eased value for everything that can be pointed at. Only one chart is on screen at a time.
  const warm = new Float32Array(Math.max(data.days.length, 32));
  let warmChart = "", told = "", read: ReadDetail = null;

  const measure = () => {
    width = canvas.clientWidth; height = canvas.clientHeight;
    if (landscape.matches !== wide) { wide = !wide; cast = buildPieces(data, wide); track = camera(wide); list = new Float32Array(cast.count * PIECE); }
    renderer.resize(Math.min(devicePixelRatio, 2));
    year?.measure();
    flags?.measure();
    // Chapters may overlap by a screen, so that one stays pinned until the next has taken over.
    // Their tops are the truth, and the last one uses the pin's own height.
    const at = sections.map(({ node }) => node.offsetTop), pin = (sections.at(-1)!.node.firstElementChild as HTMLElement).offsetHeight;
    covered = at.at(-1)! + sections.at(-1)!.node.offsetHeight;
    rip?.measure(at.at(-1)!, pin);
    tops = sections.map(({ name }, i) => ({ top: at[i]!, screen: i < at.length - 1 ? (at[i + 1]! - at[i]!) / SCREENS[name] : pin }));
    aim();
  };
  const aim = () => {
    let i = tops.length - 1;
    while (i > 0 && scrollY < tops[i]!.top) i--;
    goal = Math.min(END, START[sections[i]!.name] + (scrollY - tops[i]!.top) / tops[i]!.screen);
    wake();
  };
  const wake = () => { if (!document.hidden) frame ||= requestAnimationFrame(play); };

  const place = (pose: Pose, view: number[], x: number, y: number, z: number) => {
    const p = look(pose, x, y, z);
    return [((p.x * view[0]! + view[2]! + 1) / 2) * width, ((1 - p.y * view[1]! - view[3]!) / 2) * height, p.w] as const;
  };

  /** The slice under the pointer: a ray from the eye, met with the pie's upper face. */
  const sliceUnder = (pose: Pose, view: number[], x: number, y: number) => {
    const found = cast.slices(now);
    if (!found.length || found[0]!.rise < 0.9) return null;
    const qx = ((x / width) * 2 - 1 - view[2]!) / view[0]!, qy = (1 - (y / height) * 2 - view[3]!) / view[1]!;
    const ca = Math.cos(pose.yaw), sa = Math.sin(pose.yaw), ce = Math.cos(pose.elevation), se = Math.sin(pose.elevation);
    const world = (vx: number, vy: number, vz: number) => { const y1 = vy * ce + vz * se, z1 = vz * ce - vy * se; return [vx * ca - z1 * sa, y1, vx * sa + z1 * ca] as const; };
    const eye = world(0, 0, pose.distance), way = world(qx, qy, -pose.distance);
    for (let i = 0; i < data.reasons.length; i++) {
      const s = found[i]!, k = (s.y + PIE.height * s.size - eye[1] - pose.y) / way[1];
      const px = (eye[0] + pose.x + way[0] * k - s.x) / s.size, pz = (eye[2] + way[2] * k - s.z) / s.size;
      const turned = (((Math.atan2(pz, px) - s.from) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      if (Math.hypot(px, pz) < PIE.radius && turned < s.to - s.from) return i;
    }
    return null;
  };

  function play(time: number) {
    frame = 0;
    const passed = (time - (before || time - 16)) / 1000, dt = Math.min(passed, 0.05);
    // A slow graphics chip is spared work that nobody sees. The number of pixels never changes, so the picture never turns soft.
    // The first seconds do not count: that is the page starting up, not the chip.
    if (before && intro === 1 && level < 2 && time - before > 24 && time - before < 200) { if ((late += 2) > 40) { late = 0; renderer!.spare(++level); } } else if (late > 0) late = Math.max(0, late - 0.25);
    before = time;
    // Under the card maker nothing is drawn. The page still learns that the story is over.
    const hidden = scrollY >= covered;
    rip?.place(scrollY);
    if (hidden) now = goal;

    const ease = (rate: number) => 1 - Math.exp(-passed * rate);
    // A link to a far chapter cuts to its opening move instead of racing through the page.
    if (Math.abs(goal - now) > 2.5) { now = goal - Math.sign(goal - now) * 0.9; cut = true; intro = 1; }
    const was = now;
    now += (goal - now) * ease(8);
    if (Math.abs(goal - now) < 0.0004) now = goal;
    if (!cut && !hidden && moveEntered(was, now) >= 0) sound.play("cascade");
    pace += ((now - was) / Math.max(dt, 0.004) - pace) * ease(6);
    // The opening waits a moment for the sculpted funnel, so the storm never changes shape in front of the reader.
    // While the page's opening covers it, it stays where it is and starts as the year comes down.
    if (root.dataset.intro !== "on" && (formed || time - began > 1500)) intro = Math.min(1, intro + dt / 2.4);
    pointer.sx += (pointer.x - pointer.sx) * ease(5);
    pointer.sy += (pointer.y - pointer.sy) * ease(5);
    pointer.near += (pointer.over - pointer.near) * ease(6);
    const wave = waveAt < 0 ? 9 : (time - waveAt) / 1000;
    if (wave > 1.8) waveAt = -1;

    const pose = poseAt(track, now), view = renderer!.view(pose);
    if (hidden) { sound.blow(); tell(pose); before = 0; late = 0; return; }
    const wound = 1 - (1 - intro) ** 3, wind = gust(now), live = Math.max(pose.storm, wind);
    pose.yaw += pointer.sx * 0.07;
    pose.elevation += pointer.sy * 0.035;
    if (intro < 1) { pose.reach *= wound; pose.storm *= 0.4 + 0.6 * wound; }

    // On the cover the storm stands where the reader has put it.
    const moved = year?.move(dt, now, pose) ?? { lean: 0, trail: 0 };
    Object.assign(view, renderer!.view(pose));

    // Scrolling fast tightens and tips the funnel. A drag is added spin, and it runs on after the hand lets go.
    const rush = clamp(Math.abs(pace) * 0.35 + Math.abs(push) * 0.12);
    if (!drag) push *= Math.exp(-dt * 1.6);
    if (live > 0.01) clock += dt * ((1 - 0.45 * pose.calm) * (1 + rush * 1.6) + (1 - intro) * 3 + push);
    lean += (clamp(pace * 0.22, -0.5, 0.5) - lean) * ease(3);
    if (pose.storm > 0.01) {
      const [sx] = place(pose, view, 0, 1.9, 0), away = (pointer.sx + 1) / 2 * width - sx, reach = height * 0.4;
      bendX += (-Math.sign(away) * 0.42 * (year?.held ? 0 : pointer.near) * Math.exp(-((away / reach) ** 2)) * clamp(Math.abs(away) / (reach * 0.35)) - bendX) * ease(2.4);
    }
    const tip = bendX + lean + moved.lean, bend: [number, number] = [tip * Math.cos(pose.yaw), tip * Math.sin(pose.yaw)];
    const air = { clock, bendX: bend[0], bendZ: bend[1], spread: 1 + 0.9 * (1 - clamp(pose.storm * 2)) };

    cast.write(now, vortex.orbits(air), list);
    if (intro < 1) for (let i = 0; i < cast.flying; i++) {
      const o = i * PIECE, k = smooth(clamp(intro * 1.7 - (i % 50) / 50 * 0.7)), out = 1 + (1 - k) * 1.6;
      list[o] = list[o]! * out; list[o + 2] = list[o + 2]! * out; list[o + 1] = list[o + 1]! * (0.35 + 0.65 * k);
      for (const f of [3, 4, 5, 6]) list[o + f] = list[o + f]! * k;
    }

    // What is under the pointer.
    const pie = cast.slices(now).map((s) => ({ ...s, glow: 0 }));
    const px = ((pointer.x + 1) / 2) * width, py = ((pointer.y + 1) / 2) * height;
    let hit: (Meaning & { at: number }) | null = null, moving = false;
    if (pointer.over && pointer.free && !year?.held) {
      const slice = sliceUnder(pose, view, px, py);
      if (slice !== null) hit = { kind: "reason", index: slice, at: -1 };
      else {
        let nearest = 1e9;
        for (let i = 0; i < cast.count; i++) {
          const o = i * PIECE, r = list[o + 3]!;
          if (r < 0.01) continue;
          const means = cast.meaning(now, i);
          if (!means) continue;
          // From the middle of the piece to the middle of its upper face, whichever is closer.
          const h = means.kind === "day" && pose.storm < 0.3 ? list[o + 5]! / 2 : 0;
          const [x0, y0, w] = place(pose, view, list[o]!, list[o + 1]! - h, list[o + 2]!), [x1, y1] = h ? place(pose, view, list[o]!, list[o + 1]! + h, list[o + 2]!) : [x0, y0];
          const size = (r * view[0]! * width) / 2 / w, dy = py - clamp(py, Math.min(y0, y1), Math.max(y0, y1));
          const d = Math.hypot(px - x1, dy) / Math.max(size * (h ? 1 : 1.25), 6);
          if (d < 1 && w < nearest) { nearest = w; hit = { ...means, at: i }; }
        }
      }
    }
    const standing = cast.standing(now), chosen = read && standing?.kind === read.kind && (read.kind !== "reason" || pie[0]?.rise! > 0.9) ? read : null;
    const chart = standing ? standing.chart ?? standing.kind : "";
    if ((hit || chosen) && chart !== warmChart) { warm.fill(0); warmChart = chart; }
    for (let i = 0; i < warm.length; i++) {
      const to = hit?.index === i || chosen?.index === i ? 1 : 0, v = warm[i]!;
      if (v === to) continue;
      warm[i] = Math.abs(to - v) < 0.004 ? to : v + (to - v) * ease(to ? 16 : 7);
      moving = true;
    }
    if (warmChart === "reason") pie.forEach((s, i) => { const v = i < data.reasons.length ? warm[i]! : 0; s.glow = v * 0.55; s.y += v * LIFT.reason; });
    else if (warmChart && warmChart === chart) {
      const flat = pose.storm < 0.3, kind = standing!.kind;
      for (let i = 0; i < cast.count; i++) {
        const index = cast.meaning(now, i)?.index ?? -1, v = index < 0 ? 0 : warm[index]!, o = i * PIECE;
        if (v < 0.002) continue;
        list[o + GLOW] = v * (kind === "day" ? 1.1 : 0.4);
        // Everything rises off its tray but the Gulf, which hangs and comes forward.
        if (kind === "gulf") list[o + 2] = list[o + 2]! + v * 0.08;
        else if (kind !== "day" || flat) list[o + 1] = list[o + 1]! + v * LIFT[kind] * (list[o + 1]! < 0 ? -1 : 1);
        else for (const f of [3, 4, 5, 6]) list[o + f] = list[o + f]! * (1 + v * 0.55);
      }
    }
    // Tiles and coins breathe under the pointer, and a tap sends a ring of them up.
    if (pose.storm < 0.3 && (pointer.near > 0.01 || wave < 1.8)) {
      const mx = ((pointer.sx + 1) / 2) * width, my = ((pointer.sy + 1) / 2) * height, reach = Math.min(width, height);
      for (let i = 0; i < cast.count; i++) {
        const o = i * PIECE, means = list[o + 3]! > 0.01 ? cast.meaning(now, i) : null;
        if (!means) continue;
        const [x, y] = place(pose, view, list[o]!, list[o + 1]!, list[o + 2]!);
        const d = Math.hypot(x - mx, y - my) / reach, w = Math.hypot(x - waveX, y - waveY) / reach;
        list[o + 1] = list[o + 1]! + (means.kind === "day" ? 0.035 : 0.012) * pointer.near * Math.exp(-((d / 0.1) ** 2))
          + (wave < 1.8 ? 0.13 * Math.exp(-(((w - wave * 0.75) / 0.08) ** 2)) * (1 - wave / 1.8) : 0);
      }
    }

    const breeze = Math.max(pose.storm * 0.9, wind * 0.8) * wound;
    const digits = year?.wear(dt * (1 + rush * 0.5), now, intro === 1, pose, view, clock, tip) ?? null;
    const at = (place(pose, view, 0, 1.9, 0)[0] / width) * 2 - 1;
    sound.blow({ force: stormForce(pose.storm, wound), rush: clamp(rush + (year?.held ? 0.35 : 0)), x: at, turn: clock });
    sound.smash(year?.broke ?? 0, at);
    const row = flags?.move(dt, now, pace, pose, view, width, height, pointer, (name) => place(pose, view, ...cast.anchor(name, now, clock, pose)));
    renderer!.draw({
      pose, pieces: list, pink: pinkAt(now), slices: pie, dust: breeze > 0.01 ? vortex.dust(dt * (1 + rush), air) : null,
      clock: [clock, (clock * 1.15) % (Math.PI * 2), (clock * 0.72) % (Math.PI * 2), (clock * 0.4) % (Math.PI * 2)], bend, rush, gust: breeze,
      trail: [moved.trail * Math.cos(pose.yaw), moved.trail * Math.sin(pose.yaw)], year: digits, flags: row?.list,
    });

    rip?.copy();

    // The tag goes to the piece under the pointer, or else to the one being read.
    const spoken = hit ?? chosen;
    if (spoken) {
      const o = hit ? hit.at * PIECE : -1, { kind, index } = spoken;
      const [ax, ay, az] = o < 0 ? cast.anchor(handle(kind, index, standing?.chart), now, clock, pose) : [list[o]!, list[o + 1]! + (pose.storm < 0.3 ? list[o + 5]! / 2 : 0), list[o + 2]!];
      const [x, y] = place(pose, view, ax, ay + (o < 0 && kind !== "gulf" ? LIFT[kind] * warm[index]! : 0), az), next = `${chart}${index} ${x.toFixed(0)} ${y.toFixed(0)}`;
      if (next !== told) { told = next; document.dispatchEvent(new CustomEvent<PieceDetail>("piece", { detail: { kind, chart: standing?.chart, index, x, y } })); }
    } else if (told) { told = ""; document.dispatchEvent(new CustomEvent<PieceDetail>("piece", { detail: null })); }

    tell(pose);
    // The last section takes drags, but only once the chapter before it is gone. Until then it lies over that chapter's links.
    if (grabbed[1]!.style.pointerEvents !== (now >= START.closing ? "auto" : "")) grabbed[1]!.style.pointerEvents = now >= START.closing ? "auto" : "";
    set("--wind", live.toFixed(2));
    set("--px", pointer.sx.toFixed(2));
    set("--py", pointer.sy.toFixed(2));

    for (const beat of beats) {
      const s = now - START[beat.scene];
      const k = clamp((s - beat.a) / (beat.b - beat.a || 1)), o = clamp((s - beat.c) / (beat.d - beat.c));
      const next = `${k.toFixed(3)} ${o.toFixed(3)}`;
      if (next === beat.last) continue;
      beat.last = next;
      beat.node.style.setProperty("--k", k.toFixed(3));
      beat.node.style.setProperty("--o", o.toFixed(3));
      // As soon as it can be seen it can be used.
      beat.node.toggleAttribute("data-live", k > 0.03 && o < 0.97);
    }
    for (const { node, name, beat } of labels) {
      if (beat) { const s = now - START[beat.scene]; if (s < beat.a - 0.1 || s > beat.d + 0.1) continue; }
      const [x, y] = place(pose, view, ...cast.anchor(name, now, clock, pose));
      node.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
      if (node.dataset.drop) {
        const [, below] = place(pose, view, ...cast.anchor(node.dataset.drop, now, clock, pose));
        node.style.setProperty("--drop", `${Math.max(0, below - y).toFixed(1)}px`);
      }
    }
    const still = live < 0.01 && now === goal && intro === 1 && waveAt < 0 && !moving && !row?.moving
      && Math.abs(pointer.x - pointer.sx) + Math.abs(pointer.y - pointer.sy) < 0.002 && Math.abs(pointer.over - pointer.near) < 0.01;
    if (still) { before = 0; late = 0; } else wake();
  }

  /** What the rest of the page needs to know: the time, how far through each chapter, and the colour behind the navbar. */
  const tell = (pose: Pose) => {
    set("--c", smooth(clamp((now - 0.06) / 0.8)).toFixed(3));
    set("--t", now.toFixed(3));
    set("--pink", pinkAt(now).toFixed(3));
    set("--dark", darkAt(pose).toFixed(3));
    set("--wipe", pose.wipe.toFixed(4));
    // After a cut the chart on the way is passed in a blink, so nothing counts as landed until the scroll has caught up.
    if (Math.abs(goal - now) < 0.1) cut = false;
    landed = !cut && intro > 0.95 && landedAt(now, landed);
    if (root.dataset.landed !== String(landed)) root.dataset.landed = String(landed);
    const surface = scrollY >= covered ? "dark" : surfaceAt(now, width, height);
    if (root.dataset.surface !== surface) root.dataset.surface = surface;
    for (const name of SCENES) rail[name]?.style.setProperty("--p", clamp((now - START[name]) / SCREENS[name]).toFixed(3));
  };
  const said: Record<string, string> = {};
  const set = (name: string, value: string) => { if (said[name] !== value) root.style.setProperty(name, (said[name] = value)); };

  const stop = new AbortController(), on = { signal: stop.signal, passive: true };
  addEventListener("scroll", aim, on);
  document.addEventListener("read", (event) => { read = (event as CustomEvent<ReadDetail>).detail; wake(); }, on);
  document.addEventListener("visibilitychange", () => { before = 0; wake(); }, on);
  const point = (event: PointerEvent | MouseEvent) => {
    pointer.x = (event.clientX / width) * 2 - 1; pointer.y = (event.clientY / height) * 2 - 1; pointer.over = 1;
    pointer.free = !(event.target as Element | null)?.closest?.("a, button, input, label, dialog");
    wake();
  };
  addEventListener("pointermove", (event) => { if (event.pointerType === "mouse") point(event); }, on);
  root.addEventListener("pointerleave", () => { pointer.over = 0; pointer.x = 0; pointer.y = 0; wake(); }, on);
  addEventListener("click", (event) => {
    if ((event.target as Element).closest("a, button, input, label, dialog")) return;
    point(event);
    waveAt = performance.now(); waveX = event.clientX; waveY = event.clientY;
    // Only what bounces can ring: the slices of the pie lie still, and in the storm nothing does.
    const kind = cast.standing(now)?.kind;
    if (kind && kind !== "reason" && poseAt(track, now).storm < 0.3) sound.play("clink", pointer.x);
  }, on);

  // On the cover a drag moves the storm, which is in year.ts. At the end of the page it adds spin. The slider turns it on the cover.
  let drag: { x: number; time: number } | null = null;
  for (const node of grabbed) {
    node.style.touchAction = "pan-y";
    if (node === sections[0]!.node) continue;
    node.addEventListener("pointerdown", (event) => {
      if (event.button || (event.target as Element).closest("a, button, input, label, summary")) return;
      drag = { x: event.clientX, time: event.timeStamp };
    }, on);
  }
  addEventListener("pointermove", (event) => {
    if (!drag) return;
    const span = Math.max(event.timeStamp - drag.time, 8) / 1000, moved = (event.clientX - drag.x) / width;
    // Dragging left follows the front of the storm. Dragging right winds it back.
    push += (clamp((-moved / span) * 5, -9, 9) - push) * 0.35;
    drag = { x: event.clientX, time: event.timeStamp };
    wake();
  }, on);
  for (const end of ["pointerup", "pointercancel"]) addEventListener(end, () => { drag = null; }, on);
  addEventListener("selectstart", (event) => { if (drag) event.preventDefault(); }, { signal: stop.signal });
  if (turn) {
    let last = Number(turn.value);
    turn.addEventListener("input", () => { clock += ((Number(turn.value) - last) * Math.PI) / 180; last = Number(turn.value); wake(); }, on);
    turn.disabled = false;
  }

  // Tab reaches every control, also those not on screen, and brings the page to them. A pointer only presses what is already there.
  document.addEventListener("focusin", (event) => {
    if (sections[0]!.node.contains(event.target as Node) && now > 0.1) requestAnimationFrame(() => scrollTo({ top: 0, behavior: "instant" }));
    const beat = beats.find((b) => b.node.contains(event.target as Node));
    if (!beat) return;
    const s = now - START[beat.scene], clear = s > (beat.a + beat.b) / 2 && s < (beat.c + beat.d) / 2;
    if (beat.node.hasAttribute("data-live") && (clear || !(event.target as Element).matches(":focus-visible"))) return;
    const { top, screen } = tops[SCENES.indexOf(beat.scene)]!;
    // After the browser's own scroll to the focused element.
    requestAnimationFrame(() => scrollTo({ top: top + (beat.b + 0.12) * screen, behavior: "instant" }));
  }, on);

  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    // The plain page is far shorter, and phones take the chip away from pages in the background. The reader stays in their chapter.
    const held = matchMedia("(max-width: 1199px), (hover: none)").matches, past = scrollY >= covered;
    const i = tops.findLastIndex((t) => t.top <= scrollY);
    const place = !held ? null : past ? document.getElementById("card") : i > 0 ? sections[i]!.node : null;
    const was = place?.getBoundingClientRect().top ?? 0;
    lost();
    // Further down than the story, they keep the very line they were on.
    if (place) scrollBy({ top: place.getBoundingClientRect().top - (past ? was : 0), behavior: "instant" });
  }, { signal: stop.signal });
  const year = createYear(canvas, renderer, sections[0]!.node, place, stop.signal, wake);
  const rip = createRip(canvas), flags = createFlags(renderer, stop.signal, wake);
  const observer = new ResizeObserver(measure);
  sound.recall(stop.signal);
  listenForPresses(stop.signal);
  observer.observe(canvas);
  observer.observe(sections[0]!.node);
  measure();
  now = goal;
  if (goal < 0.3) intro = 0;
  const shaped = () => { formed = true; canvas.dataset.formed = "true"; wake(); };
  sculpt(renderer.form, stop.signal).then(shaped, (error) => { shaped(); if (!stop.signal.aborted) console.warn("The storm's form did not load, using the plain one.", error); });

  return () => {
    stop.abort();
    sound.blow();
    observer.disconnect();
    year?.dispose();
    rip?.dispose();
    cancelAnimationFrame(frame);
    if (turn) turn.disabled = true;
    if (told) document.dispatchEvent(new CustomEvent<PieceDetail>("piece", { detail: null }));
    grabbed.forEach((n, i) => { n.style.touchAction = touch[i]!; n.style.pointerEvents = ""; });
    for (const name of Object.keys(said)) root.style.removeProperty(name);
    delete root.dataset.surface;
    delete root.dataset.landed;
    for (const link of Object.values(rail)) link.removeAttribute("style");
    for (const { node } of [...labels, ...beats]) { node.removeAttribute("style"); node.removeAttribute("data-live"); }
    renderer.dispose();
  };
}

/** How far a lit piece rises. A day has to clear the days that stand in front of it. */
const LIFT: Record<Kind, number> = { day: 0.28, gulf: 0, seat: 0.05, coin: 0.05, reason: 0.07, block: 0.06 };

/** The point a read piece is named from. */
const handle = (kind: Kind, index: number, chart?: Chart) => {
  switch (kind) {
    case "coin": return `${chart === "pairs" ? "pair" : chart}:${index}`;
    case "seat": return index ? "seats:rep" : "seats:dem";
    case "block": return `disaster:${index}`;
    default: return `${kind}:${index}`;
  }
};

/** Loads the funnel's baked radius and folds. */
async function sculpt(use: (pixels: Uint8Array, width: number, height: number) => void, signal: AbortSignal) {
  const response = await fetch("/storm.png", { signal });
  if (!response.ok) throw new Error(`storm.png: ${response.status}`);
  const image = await createImageBitmap(await response.blob(), { colorSpaceConversion: "none" });
  const page = new OffscreenCanvas(image.width, image.height).getContext("2d")!;
  page.drawImage(image, 0, 0);
  const { data } = page.getImageData(0, 0, image.width, image.height);
  if (!signal.aborted) use(Uint8Array.from({ length: image.width * image.height }, (_, i) => data[i * 4]!), image.width, image.height);
}
