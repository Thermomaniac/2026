"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/button/Button";
import { CARD } from "@/content/card";
import { FIRST, shareText, surprise, toCard, type Choices } from "./content";
import { cardFile, loadKit } from "./draw";
import { player } from "./player";
import { Form } from "./Form";
import storm from "./storm.webp";
import s from "./card.module.css";

type Done = keyof typeof CARD.done;

function download(file: File) {
  const url = URL.createObjectURL(file);
  Object.assign(document.createElement("a"), { href: url, download: file.name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** Hands the card to the system, or to the clipboard, or to the downloads. It says which one really happened, or nothing when the reader changed their mind. */
async function send(make: () => Promise<File>, text: string): Promise<Done | null> {
  let canShare = false;
  try { canShare = !!navigator.canShare?.({ files: [new File(["x"], "card.png", { type: "image/png" })] }); } catch { /* Some browsers throw instead of saying no. */ }
  if (canShare) {
    const files = [await make()];
    // A phone that refuses the image with words gets the image alone.
    for (const data of [{ files, text }, { files }]) {
      try { await navigator.share(data); return "shared"; }
      catch (error) { if ((error as Error).name === "AbortError") return null; }
    }
  }
  // Safari only lets a page copy when the unfinished image is handed over during the click.
  try { await navigator.clipboard.write([new ClipboardItem({ "image/png": make() })]); return "copied"; } catch { /* Next: the link. */ }
  try { await navigator.clipboard.writeText(`${location.origin}${location.pathname}#card`); return "link"; } catch { /* Last: a file. */ }
  download(await make());
  return "kept";
}

export function Maker() {
  const [choices, setChoices] = useState(FIRST), [ready, setReady] = useState(false), [said, setSaid] = useState("");
  const [done, setDone] = useState<{ by: "save" | "share"; what: Done } | null>(null);
  const card = useMemo(() => toCard(choices), [choices]);
  const frame = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), shade = useRef<HTMLDivElement>(null), ring = useRef<HTMLCanvasElement>(null);
  const live = useRef<ReturnType<typeof player>>(undefined), latest = useRef(card), flip = useRef(false);
  latest.current = card;

  const kit = () => loadKit(frame.current!, canvas.current!, storm.src);
  useEffect(() => {
    let gone = false;
    kit().then((found) => {
      if (gone) return;
      const save = () => ring.current?.parentElement?.querySelector<HTMLElement>("[data-save]") ?? null;
      live.current = player({ frame: frame.current!, canvas: canvas.current!, shade: shade.current!, ring: ring.current!, button: save }, found, latest.current);
      setReady(true);
      void found.late?.then(() => live.current?.refresh());
    });
    return () => { gone = true; live.current?.stop(); live.current = undefined; };
  }, []);
  useEffect(() => { live.current?.show(card, flip.current); flip.current = false; }, [card]);
  useEffect(() => {
    if (!done) return;
    const timer = setTimeout(() => setDone(null), 3600);
    return () => clearTimeout(timer);
  }, [done]);

  const change = (next: Partial<Choices>) => { setSaid(""); setChoices((now) => ({ ...now, ...next })); };
  const shuffle = () => {
    const next = surprise(choices);
    flip.current = true;
    setChoices(next); setSaid(toCard(next).alt);
  };
  const make = async () => cardFile(latest.current, await kit(), `my-2026-${latest.current.shape}.png`);
  const finish = (by: "save" | "share", what: Done | null) => { setSaid(""); setDone(what && { by, what }); if (what && what !== "failed") live.current?.pop(); };
  const save = () => make().then((file) => { download(file); finish("save", "saved"); }, () => finish("save", "failed"));
  const share = () => send(make, shareText(latest.current)).then((what) => finish("share", what), () => finish("share", "failed"));

  const words = (by: "save" | "share") => (done?.by === by ? CARD.done[done.what] : CARD[by]);
  const icon = (by: "save" | "share") => (done?.by === by && done.what !== "failed" ? "check" : by);
  return (
    <Form
      choices={choices} change={change} surprise={shuffle}
      preview={
        <div ref={frame} className={s.stage} data-ready={ready || undefined}>
          <div ref={shade} className={s.shade} aria-hidden="true" />
          <canvas ref={canvas} role="img" aria-label={card.alt} />
        </div>
      }
      actions={
        <>
          <Button data-save="" variant="solid" size="lg" icon={icon("save")} onClick={save}>{words("save")}</Button>
          <Button size="lg" icon={icon("share")} onClick={share}>{words("share")}</Button>
          <canvas ref={ring} className={s.ring} aria-hidden="true" />
          <p role="status" className={s.told}>{done ? CARD.told[done.what] : <span className="hidden">{said}</span>}</p>
        </>
      }
    />
  );
}
