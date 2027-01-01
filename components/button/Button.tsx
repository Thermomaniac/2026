import type { AllHTMLAttributes, ElementType, ReactNode, Ref } from "react";
import { Icon, type IconName } from "./Icon";
import s from "./button.module.css";

type Props = Omit<AllHTMLAttributes<HTMLElement>, "size"> & {
  /** Left out, it is a link when it has an `href` and a button when it does not. */
  as?: "a" | "button" | "label" | "span" | "summary";
  /** Solid for the main action of a view, line for the ones beside it, ghost for small tools such as Close. */
  variant?: "solid" | "line" | "ghost";
  size?: "sm" | "md" | "lg";
  /** It also decides which way the icon kicks. A pair is "off, on": see `.pair` in the styles. */
  icon?: IconName | [off: IconName, on: IconName];
  /** The icon before the words, for things that switch. */
  lead?: boolean;
  /** Its longest label, when the label changes. It keeps the width still. */
  room?: string;
  /** Something that is not the label: a color sample, or the real input of a choice. */
  before?: ReactNode;
  ref?: Ref<never>;
  [data: `data-${string}`]: unknown;
};

/**
 * Every button on the site. The element itself never moves, so nothing around it can shift and the pointer cannot slip
 * off it. Only the shape drawn behind the words bends. Colours come from the section it stands on: see the styles.
 */
export function Button({ as, variant = "line", size = "md", icon, lead, room, before, className = "", children, ...rest }: Props) {
  const Tag = (as ?? (rest.href === undefined ? "button" : "a")) as ElementType;
  const names = icon === undefined ? [] : [icon].flat() as IconName[];
  const drawn = names.length > 0 && (
    <span className={`${s.icon} ${names.length > 1 ? s.pair : ""}`} data-go={names[0]}>{names.map((name) => <Icon key={name} name={name} />)}</span>
  );
  return (
    <Tag {...(Tag === "button" && { type: "button" })} {...rest} data-btn={variant} className={`${s.btn} ${s[variant]} ${s[size]} ${children ? "" : s.bare} ${className}`}>
      {variant !== "ghost" && <span className={s.face} aria-hidden="true"><i /></span>}
      {before}
      {lead && drawn}
      {children && <span className={s.label} data-room={room}><span data-label>{children}</span></span>}
      {!lead && drawn}
    </Tag>
  );
}
