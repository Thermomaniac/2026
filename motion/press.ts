import { sound } from "./sound.ts";

const PRESSED = 'a[href], button, summary, input[type="radio"], input[type="checkbox"]';
/** The sound button answers for itself, in sound.ts. */
const MUTE = "[data-sound]";
/** These move the storm, and the storm is what should be heard. */
const STORM = "[data-turn], [data-move]";

const control = (target: Element | null) => { const found = target?.closest(PRESSED) ?? null; return found && !found.closest(MUTE) ? found : null; };
/** What a press on this element sounds like. */
export const soundOf = (target: Element | null): "click" | null => (control(target) ? "click" : null);

/** Dry clicks for everything that can be pressed, and a much softer tick under a real pointer and along the sliders. */
export function listenForPresses(signal: AbortSignal) {
  const on = { signal, passive: true, capture: true }, hovers = matchMedia("(hover: hover) and (pointer: fine)");
  document.addEventListener("click", (event) => { const name = soundOf(event.target as Element); if (name) sound.play(name); }, on);
  document.addEventListener("input", (event) => { const node = event.target as HTMLElement; if (node.matches('input[type="range"]') && !node.matches(STORM)) sound.play("tick"); }, on);
  document.addEventListener("pointerover", (event) => {
    if (event.pointerType !== "mouse" || !hovers.matches) return;
    const node = control(event.target as Element);
    if (node && !node.contains(event.relatedTarget as Node | null)) sound.play("tick");
  }, on);
}
