import { FLAGS } from "@/scene/flags";
import s from "./flag.module.css";

/**
 * A country's flag, struck as a coin. Decorative: the name always stands next to it as text.
 * With `coin` this is only the place for one: the scene puts a real coin there, and the picture shows if it cannot.
 * The pictures are the same coins at rest. scripts/bake-flags.ts makes them.
 */
export function Flag({ id, coin = false }: { id: string; coin?: boolean }) {
  if (!(FLAGS as readonly string[]).includes(id)) throw new Error(`There is no flag for ${id}.`);
  return (
    <i className={s.flag} data-coin={coin ? id : undefined} aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element -- already small and at its final size */}
      <img src={`/flags/${id}.webp`} width={192} height={192} alt="" decoding="async" loading="lazy" />
    </i>
  );
}
