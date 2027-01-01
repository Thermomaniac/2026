"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/button/Button";
import { Icon } from "@/components/button/Icon";
import { Logo } from "@/components/logo/Logo";
import { Sound } from "@/components/sound/Sound";
import { PARTS } from "@/content/chapters";
import { createHide } from "./hide";
import { CHAPTERS, placeAt, readLayout, surfaceAt, type Ground, type Layout } from "./track";
import s from "./nav.module.css";

/** The card is the last chapter, and on the bar it is the button. */
const [CARD, STORY] = [PARTS.at(-1)!.chapters[0]!, PARTS.slice(0, -1)];
const LINKS = CHAPTERS.filter(({ id }) => id !== CARD.id);

/** The year, every chapter, and one button. On small screens the middle says where you are and opens the menu. */
export function Nav() {
  const onSources = usePathname().startsWith("/sources");
  const [current, setCurrent] = useState(-1);
  const [open, setOpen] = useState(false);
  const nav = useRef<HTMLElement>(null), menu = useRef<HTMLDialogElement>(null), list = useRef<HTMLUListElement>(null);
  const fill = useRef<HTMLElement>(null), plate = useRef<HTMLElement>(null);
  const over = useRef<number | null>(null), slide = useRef<(() => void) | null>(null);

  useEffect(() => {
    const root = document.documentElement, bar = nav.current!, links = LINKS.map(({ id }) => bar.querySelector<HTMLElement>(`[data-rail="${id}"]`)!);
    let layout: Layout = { spans: [], changes: [] }, stops: { left: number; width: number }[] = [];
    let frame = 0, before = 0, y = -1, index = -2, shown = false;
    let worn: Ground | null = null, from: Ground = "pale", rise = 1;
    let said: Record<string, string> = {};
    const say = (key: string, value: string, write: (value: string) => void) => { if (said[key] !== value) write((said[key] = value)); };

    const measure = () => {
      // Read without its transform, because the bar may be away.
      // The sources page groups its list by chapter, with the same ids, but it is one pale page.
      layout = onSources ? { spans: [], changes: [] } : readLayout({ top: bar.offsetTop, bottom: bar.offsetTop + bar.offsetHeight });
      const from = list.current!.getBoundingClientRect().left;
      stops = links.map((link) => {
        const at = link.getBoundingClientRect();
        return { left: at.left - from, width: at.width };
      });
      said = {};
      movePlate();
      wake();
    };

    const movePlate = () => {
      const stop = stops[over.current ?? index], node = plate.current!;
      if (stop) {
        // From nowhere it appears in place. Between two chapters it slides.
        node.style.transitionProperty = shown ? "" : "opacity";
        node.style.transform = `translateX(${stop.left.toFixed(1)}px) scaleX(${(stop.width / 100).toFixed(4)})`;
      }
      node.style.opacity = stop ? "0.07" : "0";
      shown = !!stop;
    };
    slide.current = movePlate;

    const draw = (time: number) => {
      frame = 0;
      const passed = Math.min((time - (before || time - 16)) / 1000, 0.1), raw = scrollY, calm = root.dataset.motion === "off", staged = root.dataset.stage === "on";
      before = time;
      // The same easing as the stage, so the bar changes colour with the page behind it.
      if (y < 0 || !staged) y = raw;
      if (Math.abs(raw - y) > 2.5 * innerHeight) y = raw - Math.sign(raw - y) * 0.9 * innerHeight;
      y += (raw - y) * (calm ? 1 : 1 - Math.exp(-passed * 8));
      if (Math.abs(raw - y) < 0.5) y = raw;

      const now = placeAt(layout, raw);
      say("fill", (now.index < 0 ? 0 : (now.index + now.p) / CHAPTERS.length).toFixed(4), (v) => fill.current!.style.setProperty("--f", v));
      // On stage, the stage writes these.
      if (!staged) links.forEach((link, i) => say(`p${i}`, (i < now.index ? 1 : i === now.index ? now.p : 0).toFixed(3), (v) => link.style.setProperty("--p", v)));

      const face = surfaceAt(layout, y);
      // The bar wears one colour at a time, that of most of the page behind it. A change is a short rise of its own, so it never stops halfway. Out of sight it is instant.
      const next = face.k < 0.5 ? face.from : face.to;
      if (rise === 1 && next !== worn) { from = worn ?? next; worn = next; rise = 0; }
      rise = calm || from === worn || bar.dataset.away === "true" ? 1 : Math.min(1, rise + passed / 0.32);
      say("from", from, (v) => { bar.dataset.from = v; });
      say("to", worn!, (v) => { bar.dataset.to = v; });
      say("n", (rise * rise * (3 - 2 * rise)).toFixed(3), (v) => bar.style.setProperty("--n", v));
      say("more", Math.min(1, face.k * (1 - face.k) * 16).toFixed(2), (v) => bar.style.setProperty("--more", v));
      say("veil", String(raw > 8), (v) => { bar.dataset.veil = v; });

      if (now.index !== index) { index = now.index; setCurrent(index); movePlate(); }
      if (y !== raw || rise < 1) wake(); else before = 0;
    };
    const wake = () => { frame ||= requestAnimationFrame(draw); };

    const hide = createHide(bar, () => Math.abs(scrollY - y) < innerHeight * 0.01);
    measure();
    addEventListener("scroll", wake, { passive: true });
    addEventListener("resize", measure);
    const sizes = new ResizeObserver(measure);
    sizes.observe(document.body);
    sizes.observe(list.current!);
    // The moving and the plain page have different heights and different ways to change colour.
    const mode = new MutationObserver(() => { measure(); hide.check(); });
    mode.observe(root, { attributeFilter: ["data-stage", "data-motion"] });
    return () => {
      cancelAnimationFrame(frame);
      hide.dispose();
      removeEventListener("scroll", wake);
      removeEventListener("resize", measure);
      sizes.disconnect();
      mode.disconnect();
    };
  }, [onSources]);

  const show = () => {
    const { from, to } = nav.current!.dataset, half = parseFloat(nav.current!.style.getPropertyValue("--n")) >= 0.5;
    menu.current!.dataset.from = (half ? to : from) ?? "pale";
    menu.current!.showModal();
    setOpen(true);
  };
  const close = () => menu.current!.close();

  const base = onSources ? "/" : "";
  const here = onSources ? "Sources" : CHAPTERS[current]?.name;
  const point = (i: number | null) => { over.current = i; slide.current?.(); };
  const link = (id: string) => ({ href: `${base}#${id}`, "aria-current": !onSources && CHAPTERS[current]?.id === id ? ("location" as const) : undefined });
  const sources = { href: "/sources", "aria-current": onSources ? ("page" as const) : undefined };
  const home = <a className={s.home} href={`${base}#top`} aria-label="2026, back to the start"><Logo /></a>;

  return (
    <nav ref={nav} className={s.nav} aria-label="Report" data-from="pale" data-to="pale">
      {home}

      <ul ref={list} className={s.slab} onPointerLeave={() => point(null)} onBlur={() => point(null)}>
        <i ref={plate} className={s.plate} aria-hidden="true" />
        {LINKS.map(({ id, name, part }, i) => (
          <li key={id} data-part={part.short}>
            <a {...link(id)} className={s.item} data-rail={id} onPointerEnter={() => point(i)} onFocus={() => point(i)}><span data-name={name}>{name}</span><i className={s.light} aria-hidden="true" /><i className={s.run} aria-hidden="true" /></a>
          </li>
        ))}
        <li data-part="Sources"><a {...sources} className={s.item} onPointerEnter={() => point(null)}><span data-name="Sources">Sources</span></a></li>
      </ul>

      <button type="button" className={s.open} onClick={show} aria-haspopup="dialog" aria-expanded={open} aria-label={here ? `Menu, now in ${here}` : "Menu"}>
        <span key={here} className={s.where}>{here ?? "Menu"}</span>
        {here && <span className={s.word}>Menu</span>}
        <Icon name="menu" />
        <i ref={fill} className={s.fill} aria-hidden="true" />
      </button>

      <div className={s.ends}>
        <Sound className={s.ear} />
        <Button className={s.make} variant="solid" {...link(CARD.id)}>{CARD.name}</Button>
      </div>

      <dialog ref={menu} className={s.menu} data-from="pale" aria-label="Menu" onClose={() => setOpen(false)} onClick={(event) => { if (event.target === menu.current || (event.target as Element).closest("a")) close(); }}>
        <div className={s.sheet}>
          <div className={s.top}>
            {home}
            <div className={s.ends}>
              <Sound />
              <Button variant="ghost" size="sm" icon="close" onClick={close} autoFocus>Close</Button>
            </div>
          </div>
          {STORY.map((part) => (
            <ul key={part.name} className={s.rows} aria-label={part.name} data-part={part.short}>
              {part.chapters.map(({ id, name }) => <li key={id}><a {...link(id)} className={s.row}>{name}</a></li>)}
            </ul>
          ))}
          <div className={s.last}>
            <Button variant="solid" icon="down" {...link(CARD.id)}>{CARD.name}</Button>
            <Button variant="line" icon="right" {...sources}>Sources</Button>
          </div>
        </div>
      </dialog>
    </nav>
  );
}
