"use client";

import { Button } from "@/components/button/Button";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { sound } from "@/motion/sound";
import type { ScreenId } from "@/content/types";
import type { PanelItem, PanelItems } from "./items";
import { Notes, Sources } from "./Lists";
import { Scroll } from "./Scroll";
import s from "./sources.module.css";

export function Panel({ items }: { items: PanelItems }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLElement>(null);
  const pressedOutside = useRef(false);
  // Kept after closing so the words stay while the panel slides away. The count resets scroll and details.
  const [open, setOpen] = useState<{ item: PanelItem; count: number } | null>(null);

  useEffect(() => {
    const click = (event: MouseEvent) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
      const button = (event.target as Element).closest<HTMLElement>("[data-source]");
      const item = button && items[button.dataset.source as ScreenId];
      if (!item) return;
      event.preventDefault();
      opener.current = button;
      setOpen((last) => ({ item, count: (last?.count ?? 0) + 1 }));
    };
    document.addEventListener("click", click);
    // A click from before this moment was kept for the panel: see early.ts.
    document.dispatchEvent(new Event("sources-ready"));
    return () => document.removeEventListener("click", click);
  }, [items]);

  // After the words are in, so focus lands on Close and not on an empty box.
  useEffect(() => {
    if (open) dialog.current!.showModal();
  }, [open]);

  return (
    <dialog
      ref={dialog}
      className={s.panel}
      data-sources=""
      aria-labelledby="sources-title"
      // Safari does not focus a clicked link, so the browser cannot be trusted to give focus back.
      onClose={() => { sound.hush("pencil"); opener.current?.focus({ preventScroll: true }); }}
      // Both ends of the press must be outside, or dragging to select text would close the panel.
      onPointerDown={(event) => { pressedOutside.current = event.target === dialog.current; }}
      onClick={(event) => { if (pressedOutside.current && event.target === dialog.current) dialog.current!.close(); }}
    >
      {open && (
        <div className={s.inside}>
          <div className={s.bar}>
            <p>Source &amp; plain summary</p>
            <Button variant="ghost" size="sm" icon="close" onClick={() => dialog.current!.close()}>Close</Button>
          </div>
          <Scroll key={open.count}>
            {/* Each stroke scratches from the moment it is drawn. */}
            <div className={s.body} onAnimationStart={(event) => { if (dialog.current?.open && (event.target as Element).matches("mark")) sound.play("pencil"); }}>
            <h2 id="sources-title">{open.item.title}</h2>
            {open.item.lines.map((line, i, all) => {
              // Strokes are drawn one after another down the page, so each needs its place among all of them.
              const before = all.slice(0, i).join("").split("[[").length - 1;
              return (
                <p key={line} className={s.line}>
                  {line.split(/\[\[(.*?)\]\]/).map((part, j) => (j % 2 ? <mark key={j} className={s.key} style={{ "--turn": before + (j - 1) / 2 } as CSSProperties}>{part}</mark> : part))}
                </p>
              );
            })}
            {open.item.reading && (
              <>
                <h3>How to read the chart</h3>
                <p className={`${s.reading} ${s.coins}`}>{open.item.reading.coins}</p>
                <p className={`${s.reading} ${s.bars}`}>{open.item.reading.bars}</p>
              </>
            )}
            <h3>Where this comes from</h3>
            <Sources items={open.item.sources} />
            {open.item.notes.length > 0 && (
              <details className={s.notes}>
                <Button as="summary" variant="ghost" size="sm" icon={["plus", "minus"]} lead>Technical data notes</Button>
                <Notes items={open.item.notes} />
              </details>
            )}
            </div>
          </Scroll>
        </div>
      )}
    </dialog>
  );
}
