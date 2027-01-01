import { Fragment, type CSSProperties, type ReactNode } from "react";
import s from "./stage.module.css";

export type PlateProps = { dx: [wide: number, phone: number]; dy: [wide: number, phone: number]; side?: "start" | "middle" | "end"; tone?: "mark" | "ink" | "paper"; children: ReactNode };

/**
 * A solid plate held away from its point by a line, for a fact that matters. dx and dy are pixels, first on wide
 * screens and then on phones. Low windows shorten the line. `side` says which way the plate runs from the end of the line.
 */
export function Plate({ dx, dy, side = "middle", tone = "mark", children }: PlateProps) {
  const place = { "--wx": `${dx[0]}px`, "--wy": `max(${dy[0]}px, ${(dy[0] / 9).toFixed(2)}svh)`, "--sx": `${dx[1]}px`, "--sy": `${dy[1]}px` } as CSSProperties;
  return <span className={`${s.callout} ${s[side]} ${tone === "mark" ? "" : s[tone]}`} style={place}><i /><b>{children}</b></span>;
}

/** "Highest price, 7 April" reads better in a plate on two lines. */
export const Lines = ({ children }: { children: string }) => children.split(", ").map((line, i) => (i ? <Fragment key={i}><br /><span>{line}</span></Fragment> : line));
