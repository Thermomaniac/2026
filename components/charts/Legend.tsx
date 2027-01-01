"use client";

import type { CSSProperties, ReactNode } from "react";
import type { ScreenId } from "@/content/types";
import type { StageData } from "@/lib/stage-data";
import { useSpots } from "./spots";
import s from "./legend.module.css";

export type Group = { id: string; name: string; /** The year the page is about. */ hot?: boolean; body: ReactNode };
type Props = { data: StageData; screen: ScreenId; groups: Group[]; /** The first and the last thing the columns stand under. */ from: string; to: string; /** How far a column starts before the middle of its thing, as a part of the pitch. */ lead: number; children?: ReactNode };

/** What a chart is made of, in even columns on one flat line. On wide screens the columns stand under their part of the 3D chart. */
export function Legend({ data, screen, groups, from, to, lead, children }: Props) {
  const spots = useSpots(data, screen, `${from} ${to}`), pitch = spots && (spots[1]! - spots[0]!) / (groups.length - 1);
  return (
    <div className={s.legend} style={{ "--n": groups.length, ...(pitch && { "--left": `${(spots[0]! - lead * pitch).toFixed(1)}px`, "--pitch": `${pitch.toFixed(1)}px` }) } as CSSProperties}>
      <ul className={s.groups}>{groups.map(({ id, name, hot, body }) => <li key={id} data-hot={hot}><h4>{name}</h4>{body}</li>)}</ul>
      {children}
    </div>
  );
}

export type Tone = "solid" | "hatched";
/** A sample of what a part of the chart is made of. */
export const Swatch = ({ tone }: { tone: Tone }) => <i className={s.swatch} data-tone={tone} aria-hidden="true" />;

/** One line per part: its sample, its amount, and what it is. */
export function Parts({ rows, hot }: { rows: { tone: Tone; value: string; name: string }[]; hot?: boolean }) {
  return <span className={s.parts} data-hot={hot}>{rows.map(({ tone, value, name }) => <span key={name}><Swatch tone={tone} /><b>{value}</b> <span>{name}</span></span>)}</span>;
}

/** The samples once, for windows too narrow to name them in every column. */
export const Key = ({ rows }: { rows: { tone: Tone; name: string }[] }) => <p className={s.key} aria-hidden="true">{rows.map(({ tone, name }) => <span key={name}><Swatch tone={tone} />{name}</span>)}</p>;
