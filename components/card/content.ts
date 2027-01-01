import { CARD, NAME_MAX, SITE, STORMS, WORD_MAX, WORDS } from "../../content/card.ts";
import { clip } from "./text.ts";

export type Color = "pale" | "pink" | "dark";
export type Shape = "post" | "story";
export const COLORS: Color[] = ["pale", "pink", "dark"];
export const SHAPES: Shape[] = ["post", "story"];
export const SIZE: Record<Shape, { width: number; height: number }> = { post: { width: 1080, height: 1350 }, story: { width: 1080, height: 1920 } };

/** `storm` runs from 0 to 4 without steps, so the picture follows the slider. */
export type Choices = { name: string; word: string; storm: number; color: Color; shape: Shape };

export const FIRST: Choices = { name: "", word: "Chaotic", storm: 4, color: "pale", shape: "post" };

/** What one card says and looks like. The drawing and the text alternative both read only this. */
export type Card = { caption: string; word: string; name: string; storm: number; color: Color; shape: Shape; alt: string };

const strength = (storm: number) => Math.min(STORMS.length - 1, Math.max(0, storm));
export const stormName = (storm: number) => STORMS[Math.round(strength(storm))]!;

export function toCard(choices: Choices): Card {
  const own = clip(choices.word, WORD_MAX).trim(), name = clip(choices.name, NAME_MAX).trim(), storm = strength(choices.storm);
  const caption = own ? CARD.inOneWord : CARD.wasA, word = own || stormName(storm);
  const said = [`A ${CARD.colors[choices.color].toLowerCase()} 2026 card with a ${stormName(storm).toLowerCase()}.`, `${caption}: ${word}.`, name && `Signed ${name}.`];
  return { caption, word, name, storm, color: choices.color, shape: choices.shape, alt: said.filter(Boolean).join(" ") };
}

/** The message that goes with a shared card. Some apps drop it, which is why the address is on the card as well. */
export const shareText = ({ caption, word }: Card) => `${caption === CARD.wasA ? `${caption} ${word.toLowerCase()}` : caption}. ${CARD.yours} https://${SITE}`;

/** A new card that keeps the reader's name and shape. The word and the color always change. */
export function surprise(now: Choices, random: () => number = Math.random): Choices {
  const one = <T,>(from: T[]): T => from[Math.floor(random() * from.length)]!;
  const { word, storm } = one(WORDS.filter((w) => w.word !== now.word));
  return { ...now, word, storm, color: one(COLORS.filter((c) => c !== now.color)) };
}
