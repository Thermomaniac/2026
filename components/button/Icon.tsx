/** Drawn for this page: strokes as heavy as the headlines, square ends and sharp corners. `turn` reuses one arrow for every direction. */
const ARROW = "M1 12h18M10.5 2.5L20 12l-9.5 9.5";
const ICONS = {
  right: { d: ARROW },
  down: { d: ARROW, turn: 90 },
  left: { d: ARROW, turn: 180 },
  up: { d: ARROW, turn: 270 },
  save: { d: "M12 0v13M4.5 7l7.5 7.5L19.5 7M1 21.5h22" },
  share: { d: "M12 17V4M4.5 11L12 3.5l7.5 7.5M1 21.5h22" },
  close: { d: "M3 3l18 18M21 3L3 21" },
  menu: { d: "M1 6h22M1 18h22" },
  plus: { d: "M12 2v20M2 12h20" },
  minus: { d: "M2 12h20" },
  check: { d: "M2 12l7 7.5L22 4.5" },
  shuffle: { d: "M0 5.5h5L15 18.5h5M0 18.5h5L15 5.5h5M17 1l4.5 4.5L17 10M17 14l4.5 4.5L17 23" },
  undo: { d: "M3 2v8h8M4 10a9 9 0 1 1 0 7" },
} satisfies Record<string, { d: string; turn?: number; solid?: boolean }>;

export type IconName = keyof typeof ICONS;

export function Icon({ name }: { name: IconName }) {
  const { d, turn, solid } = ICONS[name] as { d: string; turn?: number; solid?: boolean };
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d={d} transform={turn ? `rotate(${turn} 12 12)` : undefined} fill={solid ? "currentColor" : "none"} stroke="currentColor" strokeWidth={name === "shuffle" ? 4 : 5} strokeMiterlimit={10} />
    </svg>
  );
}
