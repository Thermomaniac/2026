import type { CSSProperties } from "react";
import { COPY } from "@/content/copy";
import { SCREEN_IDS, type ScreenId } from "@/content/types";
import { SETTLED, START, type Scene } from "@/scene/journey";
import s from "./behind.module.css";

/** Giant words that pass behind the objects. The move is how each one travels, so the word acts out its screen. */
const MOVES: Record<ScreenId, string> = {
  oil: "swing", gulf: "sink", politics: "shrink", prices: "climb", growth: "flatten", markets: "climb",
  tech: "swell", jobs: "shrink", "ai-jobs": "swell", disasters: "sink", forecast: "climb", "forecast-more": "flatten",
};

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** Half circles, each a little wider than the last: a spiral that needs one command per turn. */
function spiral(turns: number, first: number, step: number) {
  let x = 500 - first, d = `M${x} 500`;
  for (let i = 0; i < turns * 2; i++) {
    const r = first + i * step;
    x += i % 2 ? -2 * r : 2 * r;
    d += `A${r} ${r} 0 0 1 ${x} 500`;
  }
  return d;
}

const at = (scene: Scene, from: number, to: number) => ({ "--from": +(START[scene] + from).toFixed(2), "--for": +(to - from).toFixed(2) }) as CSSProperties;

const giant = (id: ScreenId) => {
  const { scene, from, to } = SETTLED[id], { word } = COPY[id];
  return <div key={id} className={`${s.word} ${s[MOVES[id]]}`} data-scene-of={scene} style={{ ...at(scene, from - 0.42, to + 0.36), "--letters": word.length } as CSSProperties}><span>{word}</span></div>;
};

/** Everything between the page colour and the canvas. The renderer writes --t and --c, and CSS does the rest. */
export function Behind() {
  return (
    <div className={s.behind} aria-hidden="true">
      <div className={s.pink} />
      <div className={s.whirl} style={at("cover", 0.25, 2.6)}>
        <svg viewBox="0 0 1000 1000">
          <path id="year-path" d={spiral(4.5, 46, 31)} fill="none" />
          <text>
            <textPath href="#year-path" startOffset="1%">
              {MONTHS.map((name, i) => <tspan key={name} fontSize={22 + i * 5.2}>{name}{" "}</tspan>)}
            </textPath>
          </text>
        </svg>
      </div>
      {SCREEN_IDS.filter((id) => SETTLED[id].scene !== "outlook").map(giant)}
      <div className={s.dark}>{SCREEN_IDS.filter((id) => SETTLED[id].scene === "outlook").map(giant)}</div>
    </div>
  );
}
