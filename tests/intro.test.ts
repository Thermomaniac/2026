import { readFileSync } from "node:fs";
import { createContext, runInContext } from "node:vm";
import { gzipSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { DIGITS } from "../components/intro/digits";
import { decide, open, opens, type Visit } from "../components/intro/open";
import { wind } from "../components/intro/wind";

const fresh: Visit = { motion: true, path: "/", hash: "", type: "navigate", inside: false, scrolled: 0 };

describe("the opening", () => {
  it("is for a fresh look at the top of the front page", () => {
    expect(opens(fresh)).toBe(true);
    expect(opens({ ...fresh, type: "reload" })).toBe(true);
    expect(opens({ ...fresh, type: "reload", inside: true })).toBe(true);
  });

  it("stays away from everybody else", () => {
    const others: Partial<Visit>[] = [{ motion: false }, { path: "/sources" }, { hash: "#jobs" }, { type: "back_forward" }, { inside: true }, { type: "reload", scrolled: 2 }];
    for (const other of others) expect(opens({ ...fresh, ...other }), JSON.stringify(other)).toBe(false);
  });

  it("travels as text, and stays under 8 KB", () => {
    const text = [decide, opens, open, wind].map(String);
    expect(runInContext(`(${opens})(${JSON.stringify(fresh)})`, createContext({}))).toBe(true);
    expect(gzipSync(text.join("") + JSON.stringify(DIGITS)).length).toBeLessThan(8192);
  });

  it("draws every moment of its run with nothing but a canvas, and then ends", () => {
    const pen: unknown = new Proxy({}, { get: () => () => {}, set: () => true });
    class Path2D { addPath() {} } class DOMMatrix {} class OffscreenCanvas { width = 1; height = 1; getContext() { return pen; } }
    const world = createContext({ Path2D, DOMMatrix, OffscreenCanvas, canvas: new OffscreenCanvas(), digits: DIGITS.wide });
    const frames = runInContext(`const q=(${wind})(canvas,{w:1440,h:900,z:2,digits,gap:-0.03});let ms=1,n=0;for(;n<90;n++)if(!q.play(ms+=50))throw new Error("It ended too early.");
      q.leave({x:33,y:771,em:567,eye:[1200,480],rate:1});n=0;while(q.play(ms+=50)&&n<90)n++;n`, world);
    expect(frames).toBeGreaterThan(14);
    expect(frames).toBeLessThan(24);
  });

  it("knows the same year as the cover", () => {
    const css = readFileSync("components/cover/cover.module.css", "utf8"), year = [...css.matchAll(/\.year \{[^}]*font-stretch: (\d+)%;[^}]*letter-spacing: (-[\d.]+)em/g)].map((m) => [Number(m[1]), Number(m[2])]);
    // digits.ts is traced at these widths, and open.ts sets these gaps. See glyph widths in both.
    expect(year).toEqual([[52, -0.02], [98, -0.03]]);
    expect(String(open)).toMatch(/-0?\.03\s*:\s*-0?\.02/);
  });
});
