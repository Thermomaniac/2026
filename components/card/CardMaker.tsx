import { Button } from "@/components/button/Button";
import { CARD } from "@/content/card";
import { FIRST } from "./content";
import { Form } from "./Form";
import { Near } from "./Near";
import s from "./card.module.css";

/** Part 3, the card studio. The first card and its controls are plain HTML from the server. The working studio takes their place when the reader gets close. */
export function CardMaker() {
  return (
    <section className={s.card} aria-labelledby="card-title">
      <header className={s.head}>
        <h2 id="card-title" tabIndex={-1}>{CARD.title}</h2>
        <noscript><p>{CARD.script}</p></noscript>
      </header>
      <Near>
        <Form
          choices={FIRST}
          preview={<div className={s.wait}>2026</div>}
          actions={<><Button as="span" variant="solid" size="lg" icon="save">{CARD.save}</Button><Button as="span" size="lg" icon="share">{CARD.share}</Button></>}
        />
      </Near>
    </section>
  );
}
