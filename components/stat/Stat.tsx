import type { Stat as Words } from "@/content/types";
import { fill, shown } from "@/lib/fill";
import type { Report } from "@/lib/schema";
import { Signed } from "./Signed";
import s from "./stat.module.css";

/** A number and, right beside it, what it measures. The number is always the biggest thing. */
export function Stat({ report, stat, size = "sub", className = "" }: { report: Report; stat: Words; size?: "main" | "pair" | "sub"; className?: string }) {
  const value = shown(report, stat.metric), percent = value.endsWith("%"), label = fill(report, stat.label);
  return (
    <p className={`${s.stat} ${s[size]} ${stat.tone === "ink" ? s.plain : ""} ${label.length > 70 ? s.long : ""} ${className}`}>
      <b className={s.number}>
        <span><Signed>{value.replace(/%$/, "")}</Signed>{percent && <span className={s.percent}>%</span>}</span>
        {stat.unit && <>{" "}<span className={s.unit}>{stat.unit}</span></>}
      </b>{" "}
      <span className={stat.silent ? "hidden" : s.what}>{label}</span>
    </p>
  );
}
