import { afterEach, expect, test, vi } from "vitest";
import { COLORS, FIRST, SHAPES, shareText, SIZE, stormName, surprise, toCard } from "../components/card/content.ts";
import { dissolve } from "../components/card/draw.ts";
import { canSpace, clip, fitText, graphemes, loud } from "../components/card/text.ts";
import { CARD, NAME_MAX, SITE, STORMS, WORD_MAX, WORDS } from "../content/card.ts";

/** Every character as wide as it is tall. */
const square = (text: string) => graphemes(text).length * 100;

test("typed text is cut by what a reader sees as one character", () => {
  expect(clip("W".repeat(40), NAME_MAX)).toHaveLength(NAME_MAX);
  expect(graphemes(clip("👩‍👩‍👧‍👦".repeat(30), WORD_MAX))).toHaveLength(WORD_MAX);
  expect(clip("শাহরিয়ার রাতুল", NAME_MAX)).toBe("শাহরিয়ার রাতুল");
  expect(clip("  one\ntwo\u202e", 24)).toBe("one two");
});

test("fitted text never runs past its width and never drops below the smallest size", () => {
  for (const text of ["Hi", "Chaotic", "W".repeat(14), "W".repeat(24), "🌪️".repeat(24), "محمد عبد الرحمن"])
    for (const width of [120, 480, 900]) {
      const fit = fitText(text, width, 170, 28, square);
      expect((square(fit.text) * fit.size) / 100, `${text} in ${width}`).toBeLessThanOrEqual(width + 0.01);
      expect(fit.size).toBeGreaterThanOrEqual(28);
      expect(fit.size).toBeLessThanOrEqual(170);
    }
  expect(fitText("Hi", 900, 170, 28, square)).toEqual({ text: "Hi", size: 170 });
});

test("joined scripts are never letter-spaced", () => {
  expect(["Zoë", "−41%", "It’s"].every(canSpace)).toBe(true);
  expect(["শাহরিয়ার", "محمد"].some(canSpace)).toBe(false);
});

test("Latin words are set in capitals and other scripts are left alone", () => {
  expect(loud("Zoë’s")).toBe("ZOË’S");
  expect(loud("ঝড়")).toBe("ঝড়");
  expect(loud("Wild 🌪️")).toBe("Wild 🌪️");
});

test("the card says what was chosen, in words too", () => {
  const card = toCard({ ...FIRST, name: " Maya " });
  expect(card).toMatchObject({ caption: CARD.inOneWord, word: "Chaotic", name: "Maya", storm: 4 });
  for (const part of ["pale", "Chaotic", "Maya", "full tornado"]) expect(card.alt).toContain(part);
});

/** The card belongs to the reader. The only figure on it is the year. */
test("the card carries nothing about the world", () => {
  for (const color of COLORS) for (const shape of SHAPES) {
    const { alt } = toCard({ ...FIRST, name: "Maya", color, shape });
    expect(alt.replaceAll("2026", ""), alt).not.toMatch(/[\d$%]|source|world/i);
  }
  expect(JSON.stringify(CARD)).not.toMatch(/meanwhile|in the world|source|\u2014|[{][a-z]/i);
});

test("an empty card still says something", () => {
  expect(toCard({ ...FIRST, word: "  ", storm: 1 })).toMatchObject({ caption: CARD.wasA, word: STORMS[1], name: "" });
});

test("a shared card says where to make one, with or without a word", () => {
  expect(shareText(toCard(FIRST))).toBe(`My 2026 in one word. Make yours: https://${SITE}`);
  expect(shareText(toCard({ ...FIRST, word: "" }))).toBe(`My 2026 was a full tornado. Make yours: https://${SITE}`);
});

test("the storm follows the slider without steps and is named by the nearest strength", () => {
  expect(toCard({ ...FIRST, storm: 2.25 }).storm).toBe(2.25);
  expect(toCard({ ...FIRST, storm: 9 }).storm).toBe(4);
  expect([0, 0.25, 1.75, 4].map(stormName)).toEqual([STORMS[0], STORMS[0], STORMS[2], STORMS[4]]);
});

test("the saved sizes are what the networks ask for", () => {
  expect(SIZE).toEqual({ post: { width: 1080, height: 1350 }, story: { width: 1080, height: 1920 } });
});

test("a surprise is always new and keeps the name and the shape", () => {
  let now = { ...FIRST, name: "Maya", shape: "story" as const } as typeof FIRST;
  for (let i = 0; i < 300; i++) {
    const next = surprise(now);
    expect(next.word).not.toBe(now.word);
    expect(next.color).not.toBe(now.color);
    expect(next.storm).toBe(WORDS.find((w) => w.word === next.word)!.storm);
    expect(next).toMatchObject({ name: "Maya", shape: "story" });
    now = next;
  }
});

test("a coin that leaves the card is gone before its room ends, without a jump", () => {
  for (const room of [0, 14, 40, 120, 420]) {
    let before = dissolve(-room - 1, room);
    expect(before).toEqual({ at: -room - 1, show: 1 });
    for (let past = -room; past < room * 20; past += 0.25) {
      const now = dissolve(past, room);
      expect(now.at).toBeGreaterThanOrEqual(before.at);
      expect(now.at - before.at).toBeLessThan(1.01);
      expect(now.show).toBeLessThanOrEqual(before.show);
      if (now.at > room * 0.6) expect(now.show, `${past} of ${room}`).toBe(0);
      before = now;
    }
  }
});

/** The loader as a phone runs it, with fonts that do what `load` says. */
async function kitWith(load: (font: string) => Promise<unknown>, decode: () => Promise<void> = async () => {}) {
  vi.resetModules();
  vi.stubGlobal("getComputedStyle", (node: { family: string }) => ({ fontFamily: node.family }));
  vi.stubGlobal("Image", class { src = ""; decode = decode; });
  vi.stubGlobal("document", { fonts: { load, ready: Promise.resolve() } });
  const { loadKit } = await import("../components/card/draw.ts");
  const node = (family: string) => ({ family }) as unknown as Element;
  return loadKit(node('"Anybody", "Anybody Fallback"'), node('"Instrument Sans", "Instrument Sans Fallback"'), "storm.webp");
}
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

test("a phone without Arial still gets its card", async () => {
  const asked: string[] = [];
  const kit = await kitWith(async (font) => { asked.push(font); if (font.includes("Fallback")) throw new Error("A network error occurred."); return []; });
  expect(asked).toEqual(['900 100px "Anybody"', '700 40px "Instrument Sans"']);
  expect(kit.display).toBe('"Anybody", "Anybody Fallback"');
  expect(kit.storm).not.toBeNull();
});

test("a font or picture that fails or never answers does not keep the card away", async () => {
  vi.useFakeTimers();
  let kit: unknown;
  void kitWith((font) => (font.includes("Anybody") ? Promise.reject(new Error("no")) : new Promise(() => {})), () => new Promise(() => {})).then((k) => { kit = k; });
  await vi.advanceTimersByTimeAsync(3900);
  expect(kit).toBeUndefined();
  await vi.advanceTimersByTimeAsync(200);
  expect(kit).toMatchObject({ storm: null });
});

test("a storm picture that comes late is still on the card that gets saved", async () => {
  vi.useFakeTimers();
  let arrive = () => {};
  const loading = kitWith(async () => [], () => new Promise<void>((done) => { arrive = done; }));
  await vi.advanceTimersByTimeAsync(4100);
  const kit = await loading;
  expect(kit.storm).toBeNull();
  arrive();
  await kit.late;
  expect(kit.storm).not.toBeNull();
});
