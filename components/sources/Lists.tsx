import type { Note, SourceLine } from "./items";
import s from "./sources.module.css";

export function Sources({ items }: { items: SourceLine[] }) {
  return (
    <ul className={s.list}>
      {items.map((source) => (
        <li key={source.id}>
          <strong>{source.publisher}.</strong> <a href={source.url}>{source.title}</a>. <span className={s.date}>{source.date}</span>
        </li>
      ))}
    </ul>
  );
}

/** `anchors` puts each number's id on the page, for links to a single figure. */
export function Notes({ items, anchors = false }: { items: Note[]; anchors?: boolean }) {
  return items.map((note) => (
    <div key={note.id} id={anchors ? note.id : undefined} className={s.entry}>
      <h4>{note.name}</h4>
      <dl>
        <dt>Figure</dt><dd><strong>{note.figure}</strong></dd>
        <dt>Period</dt><dd>{note.period}</dd>
        <dt>Status</dt><dd>{note.status}</dd>
        <dt>What it measures</dt><dd>{note.definition}</dd>
        <dt>How it was worked out</dt><dd>{note.calculation}</dd>
        <dt>Licence</dt>
        <dd>{note.licences.map((licence) => <a key={licence.name} href={licence.url}>{licence.name}</a>)}</dd>
      </dl>
    </div>
  ));
}
