import { expect, test } from "vitest";
import { soundOf } from "../motion/press.ts";

/** An element that understands the plain selectors used here: tag, [attr] and [attr="value"]. */
const el = (tag: string, attrs: Record<string, string> = {}, parent?: Element): Element => {
  const fits = (one: string) => {
    const name = one.match(/^[a-z]+/)?.[0];
    return (!name || name === tag) && [...one.matchAll(/\[([\w-]+)(?:="([^"]*)")?\]/g)].every(([, key, value]) => key! in attrs && (value === undefined || attrs[key!] === value));
  };
  const self = { closest: (list: string) => (list.split(",").some((one) => fits(one.trim())) ? self : parent?.closest(list) ?? null) } as unknown as Element;
  return self;
};

test("everything that can be pressed clicks, also when its icon is hit", () => {
  for (const node of [el("button"), el("a", { href: "#card" }), el("summary"), el("input", { type: "radio" }), el("svg", {}, el("button"))]) expect(soundOf(node)).toBe("click");
});

test("text, the page itself, the storm's own sliders and the sound button do not", () => {
  for (const node of [null, el("p"), el("label"), el("input", { type: "text" }), el("input", { type: "range", "data-turn": "" }), el("input", { type: "range", "data-move": "" }), el("button", { "data-sound": "" })]) expect(soundOf(node)).toBeNull();
});
