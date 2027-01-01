import s from "./stat.module.css";

/** A figure in the display font with a minus or plus sign that is long enough to see. */
export function Signed({ children }: { children: string }) {
  const sign = /^[−+]/.exec(children)?.[0];
  return sign ? <><span className={s.sign}>{sign}</span>{children.slice(1)}</> : children;
}
