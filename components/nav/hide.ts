/** Near the top the bar always stays. */
const TOP = 80;
/** How far the page has to move before it counts as scrolling, and how little is only the tail of a swipe. */
const DEAD = 12, NOISE = 2;
/** How long the page has to rest before the bar comes back, in milliseconds. */
const REST = 450;

/**
 * Takes the bar away while the page moves and brings it back once it rests. `settled` says whether the colours behind the
 * bar have arrived, so it never comes back in the wrong ones.
 */
export function createHide(bar: HTMLElement, settled: () => boolean) {
  const root = document.documentElement, pointer = matchMedia("(hover: hover)"), stop = new AbortController(), on = { signal: stop.signal, passive: true };
  /** A finger can pull the page past either end. That bounce is not scrolling. */
  const at = () => (pointer.matches ? scrollY : Math.max(0, Math.min(scrollY, root.scrollHeight - innerHeight)));
  let still = at(), last = still, timer = 0;

  const show = () => { clearTimeout(timer); timer = 0; still = last = at(); bar.dataset.away = "false"; };
  /** A touch leaves `:hover` behind and a click leaves focus behind, so only a real pointer and visible focus count. */
  const held = () => scrollY < TOP || root.dataset.motion === "off" || !!bar.querySelector("dialog[open], :focus-visible") || (pointer.matches && bar.matches(":hover"));
  const rest = () => { if (settled()) show(); else timer = window.setTimeout(rest, 60); };

  addEventListener("scroll", () => {
    if (held()) return show();
    const y = at();
    if (Math.abs(y - still) < DEAD || Math.abs(y - last) < NOISE) return;
    last = y;
    bar.dataset.away = "true";
    clearTimeout(timer);
    timer = window.setTimeout(rest, REST);
  }, on);
  // Tab can reach a link while the bar is away.
  bar.addEventListener("focusin", () => { if (held()) show(); }, on);
  return { check: () => { if (held()) show(); }, dispose: () => { clearTimeout(timer); stop.abort(); } };
}
