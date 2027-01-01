import { type CSSProperties, type ReactNode } from "react";
import { SourceButton } from "@/components/sources/SourceButton";
import { Stat } from "@/components/stat/Stat";
import { COPY, PARTS_COPY } from "@/content/copy";
import type { ScreenId } from "@/content/types";
import { fill } from "@/lib/fill";
import type { Report } from "@/lib/schema";
import { SCREENS, SETTLED, START, type Scene as Name } from "@/scene/journey";
import { Plate, type PlateProps } from "./Plate";
import s from "./stage.module.css";

/** A chapter. It holds still while the reader scrolls through its screens. A link to it lands on the first one. */
export function Scene({ name, label, first, className = "", children }: { name: Name; label: string; first?: ScreenId; className?: string; children: ReactNode }) {
  return (
    <section id={name} data-scene={name} className={`${s.scene} ${className}`} style={{ "--screens": SCREENS[name], "--land": first ? SETTLED[first].from + 0.12 : 0.9 } as CSSProperties} aria-labelledby={label}>
      <div className={s.pin}>{children}</div>
    </section>
  );
}

/** One thing said at one moment. Times are in screens from the start of the chapter: in, settled, leaving, gone. */
export function Beat({ time, chart, className = "", style, children }: { time: string; chart?: ScreenId; className?: string; style?: CSSProperties; children: ReactNode }) {
  return <div data-beat={time} data-chart={chart} className={`${s.beat} ${className}`} style={style}>{children}</div>;
}

/** Words arrive before the chart stands still and leave after it moves. The scene owns the times. */
const around = (id: ScreenId, before: number, settled: number, after: number) => {
  const { from, to } = SETTLED[id];
  return [from - before, from - settled, to, to + after].map((v) => v.toFixed(2)).join(" ");
};

type ScreenProps = {
  id: ScreenId;
  report: Report;
  /** How many of the smaller numbers belong right next to the main one. */
  beside?: number;
  /** Labels pinned to the 3D chart. */
  labels: ReactNode;
  /** The same chart without 3D. */
  plain: ReactNode;
  /** A control for the chart. It sits right under it. */
  tool?: ReactNode;
  /** What the tones mean, when the labels have no room to say it. */
  legend?: ReactNode;
  /** More of the same chart, in words. */
  list?: ReactNode;
  /** Words that belong between the headline and the chart. */
  under?: ReactNode;
  className?: string;
};

/** One chart with its words, always in the same places: what happened at the top left, more numbers along the bottom, the source at the bottom right. */
export function Screen({ id, report, beside = 0, labels, plain, tool, legend, list, under, className = "" }: ScreenProps) {
  const copy = COPY[id];
  return (
    <>
      <Beat time={around(id, 0.3, 0.02, 0.25)} className={`${s.head} ${className}`}>
        <h3 id={`${id}-title`}><Words>{fill(report, copy.headline)}</Words></h3>
        <div className={s.main}><Stat report={report} stat={copy.main} size={beside ? "pair" : "main"} />{copy.more.slice(0, beside).map((stat) => <Stat key={stat.metric} report={report} stat={stat} size="pair" />)}</div>
        {under && <div className={s.extra} data-under="head">{under}</div>}
      </Beat>
      <Beat time={around(id, 0.06, -0.02, 0.12)} chart={id} className={`${s.labels} ${className}`}>{labels}</Beat>
      <div className={`${s.plain} ${className}`}>{plain}</div>
      <Beat time={around(id, 0.2, 0, 0.25)} className={`${s.foot} ${className}`} style={{ "--late": START[SETTLED[id].scene] + SETTLED[id].from + (SETTLED[id].to - SETTLED[id].from) * 0.5 } as CSSProperties}>
        {legend && <div className={s.legend}>{legend}</div>}
        {tool && <div className={s.tool}>{tool}</div>}
        <div className={s.late}>
          {list && <div className={s.list}>{list}</div>}
          {under && <div className={s.again} data-under="foot">{under}</div>}
          {copy.more.length > beside && <ul className={s.more}>{copy.more.slice(beside).map((stat) => <li key={stat.metric}><Stat report={report} stat={stat} /></li>)}</ul>}
        </div>
        <SourceButton screen={id} className={s.source} />
      </Beat>
    </>
  );
}

/** The name of a part, alone on the page for a moment before its first chart. */
export function Opening({ part, time, className = "" }: { part: keyof typeof PARTS_COPY; time: string; className?: string }) {
  const { name, line } = PARTS_COPY[part];
  return (
    <Beat time={time} className={`${s.opening} ${className}`}>
      <h2 id={`part-${part}`}>{name.split(" ")[0]} <br />{name.split(" ").slice(1).join(" ")}</h2>
      <p>{line}</p>
    </Beat>
  );
}

/** Words that light up one after another as the reader scrolls. */
export function Words({ children }: { children: string }) {
  const words = children.split(" ");
  return words.map((word, i) => (
    <span key={i} className={s.word} style={{ "--i": i / words.length } as CSSProperties}>{word}{i < words.length - 1 ? " " : ""}</span>
  ));
}

/** Text pinned to a point in the 3D scene. The class says which side of the point it takes. */
export function Mark({ at, side = "over", className = "", children }: { at: string; side?: "over" | "under" | "left" | "right"; className?: string; children: ReactNode }) {
  return <span data-at={at} className={`${s.mark} ${className}`} aria-hidden="true"><span className={s[side]}>{children}</span></span>;
}

/** A plate whose point is a piece of the 3D chart. */
export function Callout({ at, className = "", ...plate }: PlateProps & { at: string; className?: string }) {
  return <span data-at={at} className={`${s.mark} ${className}`} aria-hidden="true"><Plate {...plate} /></span>;
}
