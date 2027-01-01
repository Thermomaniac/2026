import type { CSSProperties } from "react";
import { Button } from "@/components/button/Button";
import { Sound } from "@/components/sound/Sound";
import { CONTROLS, HERO } from "@/content/copy";
import { SCREENS } from "@/scene/journey";
import { sheen } from "@/scene/shine";
import s from "./cover.module.css";
import { TILT } from "./orbit";

/** The light on the still year, for the narrow digits of a phone and the wide ones. The sizes are those of `.year` in em: its digits are 0.69 high and begin 0.04 above its box, which has 0.1 of room round it here. */
const light = (width: number) => sheen(width / 0.69, 0.69, [0.1, 0.06]);
const LIGHT = { "--tall": light(1.311), "--wide": light(2.43) } as CSSProperties;

/** The year, as big as the page allows. */
function Title() {
  return <div className={s.year} aria-hidden="true">{[...HERO.year].map((digit, i) => <i key={i} style={{ "--i": i } as CSSProperties}>{digit}</i>)}</div>;
}

/** One stroke of the ring: a wider one in the colour of the page, so it reads over cloud, coins and digits, and the ink. */
const Stroke = ({ part }: { part: string }) => <><path className={s.gap} data-part={part} /><path data-part={part} /></>;

/** A ring round the waist of the storm, open at the front for the word. motion/year.ts gives it its size and moves it. */
function Ring() {
  return (
    <span className={s.grip} data-grip aria-hidden="true">
      <svg width="1" height="1">
        <defs>
          <linearGradient id="ring-back"><stop offset="0" stopColor="var(--mark)" /><stop offset=".4" stopColor="var(--mark)" stopOpacity="0" /><stop offset=".6" stopColor="var(--mark)" stopOpacity="0" /><stop offset="1" stopColor="var(--mark)" /></linearGradient>
          <path id="ring-line" data-part="line" />
        </defs>
        <g transform={`scale(1 ${TILT})`}>
          <g className={s.focus}><Stroke part="round" /></g>
          <path className={s.back} data-part="back" />
          <g className={s.left}><g><Stroke part="left" /></g></g>
          <g className={s.right}><g><Stroke part="right" /></g></g>
        </g>
        <text dy="0.36em"><textPath href="#ring-line" startOffset="50%" textAnchor="middle">{CONTROLS.year.drag}</textPath></text>
      </svg>
    </span>
  );
}

export function Cover() {
  return (
    <section id="top" data-scene="cover" className={s.track} style={{ "--screens": SCREENS.cover } as CSSProperties} aria-labelledby="title">
      <div className={s.cover}>
        <div className={s.storm}>
          {/* Lazy, so the moving page, which hides it, never downloads it. */}
          <img className={s.still} src="/storm-poster.webp" width={800} height={854} loading="lazy" alt="A tornado in deep green and magenta, with coins caught in the wind." />
        </div>
        <div className={s.plainTitle} style={LIGHT}><Title /></div>

        {/* The moving page's year. It lands, and then the scene draws it, in pieces the storm can take. See motion/year.ts. */}
        <div className={s.solid} data-year><Title /></div>

        <h1 id="title" className={s.line}><span className="hidden">{HERO.year}. </span>{HERO.line} <em>{HERO.storm}</em></h1>
        <p className={s.go} data-ways>
          <Button variant="solid" size="lg" icon="down" href="#energy">{HERO.buttons.story}</Button>
          <Button size="lg" icon="right" href="#outlook">{HERO.buttons.outlook}</Button>
        </p>

        <p className={s.restore} data-restore hidden><Button size="sm" icon="undo" lead>{CONTROLS.year.restore}</Button></p>
        <p className="hidden" role="status" data-year-said />
        {/* The storm itself is the handle. This one is for keyboards, and the ring shows where to pull. */}
        <label className={s.move}>
          <span className="hidden">{CONTROLS.year.move}</span>
          <input className="hidden" type="range" min={0} max={3} step={0.25} defaultValue={3} disabled data-move />
          <Ring />
        </label>

        <div className={s.ear}><Sound /></div>
        <label className={s.turn}>
          <span>{CONTROLS.spin.label}</span>
          <input type="range" min={0} max={359} defaultValue={0} disabled data-turn />
        </label>
      </div>
    </section>
  );
}
