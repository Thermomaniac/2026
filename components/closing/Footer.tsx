import { Icon } from "@/components/button/Icon";
import { CLOSING, FOOTER } from "@/content/copy";
import s from "./closing.module.css";

/** Each half of a sentence is a line of its own on a phone. The words are cut so that every line fills the measure. */
const Line = ({ children }: { children: readonly string[] }) => <p>{children.map((part, i) => <span key={part}>{part}{i < children.length - 1 ? " " : ""}</span>)}</p>;

/** The last word, as loud as the first: two sentences across the whole page, two ways on, and the small print. */
export function Footer() {
  return (
    <footer className={s.footer}>
      <div className={s.loud}><Line>{FOOTER.storm}</Line><Line>{FOOTER.numbers}</Line></div>
      <nav className={s.ways} aria-label={FOOTER.ways}>
        <a href="/sources"><span>{FOOTER.sources}</span><i><Icon name="right" /></i></a>
        <a href="#top"><span>{CLOSING.top}</span><i><Icon name="up" /></i></a>
      </nav>
      <div className={s.small}><p>{FOOTER.project}</p><p>{FOOTER.data}</p></div>
    </footer>
  );
}
