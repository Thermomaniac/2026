import type { ChangeEvent, CompositionEvent, CSSProperties, ReactNode } from "react";
import { Button } from "@/components/button/Button";
import { CARD, NAME_MAX, STORMS, WORD_MAX, WORDS } from "@/content/card";
import { COLORS, SHAPES, stormName, type Choices } from "./content";
import { LOOK } from "./draw";
import { clip, graphemes } from "./text";
import s from "./card.module.css";

type Props = { choices: Choices; change?: (next: Partial<Choices>) => void; surprise?: () => void; preview: ReactNode; actions: ReactNode };

/** Your word and your storm on the left, the card in the middle, its style and the way out on the right. Without `change` it is a still picture of itself. */
export function Form({ choices, change, surprise, preview, actions }: Props) {
  const on = (get: (e: ChangeEvent<HTMLInputElement>) => Partial<Choices>) => (change ? { onChange: (e: ChangeEvent<HTMLInputElement>) => change(get(e)) } : { readOnly: true });
  // Cutting the text while a Bangla or Japanese keyboard is still composing a letter would break that letter.
  const typed = (key: "name" | "word", max: number) => ({
    ...on((e) => ({ [key]: (e.nativeEvent as InputEvent).isComposing ? e.target.value : clip(e.target.value, max) })),
    ...(change && { onCompositionEnd: (e: CompositionEvent<HTMLInputElement>) => change({ [key]: clip(e.currentTarget.value, max) }) }),
  });
  const top = STORMS.length - 1;
  return (
    <div className={s.maker}>
      <div className={s.left}>
        <fieldset>
          <legend><b>{CARD.word}</b> <span>{CARD.wordHint}</span></legend>
          <label className={`${s.field} ${s.word}`}>
            <span className="hidden">{CARD.ownWord}</span>
            <input type="text" value={choices.word} placeholder={CARD.empty} dir="auto" autoComplete="off" autoCapitalize="words" spellCheck={false} enterKeyHint="done" {...typed("word", WORD_MAX)} />
            <i aria-hidden="true">{graphemes(choices.word).length}/{WORD_MAX}</i>
          </label>
          <div className={s.words}>
            {WORDS.map(({ word }) => (
              <label key={word}><input type="radio" name="card-word" value={word} checked={choices.word === word} {...on(() => ({ word }))} /><span>{word}</span></label>
            ))}
          </div>
        </fieldset>

        <div className={s.storm} style={{ "--p": choices.storm / top } as CSSProperties}>
          <label htmlFor="card-storm"><b>{CARD.storm}</b> <output htmlFor="card-storm">{stormName(choices.storm)}</output></label>
          <div className={s.track}>
            {STORMS.map((name, i) => <i key={name} style={{ "--at": i / top } as CSSProperties} data-on={choices.storm >= i || undefined} />)}
            <span className={s.thumb} aria-hidden="true"><em /><i /></span>
            <input id="card-storm" type="range" min={0} max={top} step={0.25} value={choices.storm} aria-valuetext={stormName(choices.storm)} {...on((e) => ({ storm: Number(e.target.value) }))} />
          </div>
          <p aria-hidden="true"><span>{CARD.calm}</span><span>{CARD.wild}</span></p>
        </div>

        <div className={s.surprise}><Button icon="shuffle" onClick={surprise}>{CARD.surprise}</Button></div>
      </div>

      <div className={s.frame}>{preview}</div>

      <div className={s.right}>
        <fieldset>
          <legend><b>{CARD.color}</b></legend>
          <div className={s.colors}>
            {COLORS.map((color) => {
              const look = LOOK[color];
              return (
                <label key={color} style={{ "--page-is": look.page, "--year-is": look.year, "--paper-is": look.paper } as CSSProperties}>
                  <input type="radio" name="card-color" value={color} checked={choices.color === color} {...on(() => ({ color }))} />
                  <i aria-hidden="true">26</i><span>{CARD.colors[color]}</span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <fieldset>
          <legend><b>{CARD.shape}</b></legend>
          <div className={s.shapes}>
            {SHAPES.map((shape) => (
              <label key={shape}>
                <input type="radio" name="card-shape" value={shape} checked={choices.shape === shape} {...on(() => ({ shape }))} />
                <i data-shape={shape} aria-hidden="true" /><span>{CARD.shapes[shape]} <small>{CARD.ratios[shape]}</small></span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className={s.name}>
          <label htmlFor="card-name"><b>{CARD.name}</b> <span>{CARD.optional}</span></label>
          <div className={s.field}><input id="card-name" type="text" value={choices.name} placeholder={CARD.ownName} dir="auto" autoComplete="off" spellCheck={false} enterKeyHint="done" aria-describedby="card-private" {...typed("name", NAME_MAX)} /></div>
          <p id="card-private">{CARD.private}</p>
        </div>

        <div className={s.actions}>{actions}</div>
      </div>
    </div>
  );
}
