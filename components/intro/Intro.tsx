import { DIGITS } from "./digits";
import { decide, open, opens } from "./open";
import { wind } from "./wind";

/**
 * Everything the opening needs is in the HTML, so it does not wait for a file. Without scripts, without motion and on any
 * visit that is not a fresh one, `data-intro` is never set and none of this shows. The last animation is the way out if the
 * script dies: after 7.5 seconds the page is uncovered whatever happens.
 */
const STYLE = `#intro{display:none}
html[data-intro=on]{animation:intro-ground 7.5s}
@keyframes intro-ground{from,to{background:#071512}}
html[data-intro] #intro{display:block;position:fixed;inset:0;z-index:99;width:100%;height:100%;background:#071512;touch-action:none;animation:intro-out 1ms 7.5s forwards}
html[data-intro=leave] #intro{background:none}
html[data-opened] [data-year] i{animation:none!important}
@keyframes intro-out{to{visibility:hidden;pointer-events:none}}`;

/** For the head: the look, and whether this visit gets the opening at all. */
export function IntroGate() {
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: STYLE }} />
      <script dangerouslySetInnerHTML={{ __html: `(${decide})(${opens})` }} />
    </>
  );
}

/** The opening: the year in a whirl of torn strokes, which lands as the year on the cover. See wind.ts for the picture and open.ts for when. */
export function Intro() {
  return (
    <>
      <canvas id="intro" aria-hidden="true" suppressHydrationWarning />
      <script dangerouslySetInnerHTML={{ __html: `(${open})(${wind},${JSON.stringify(DIGITS)})` }} />
    </>
  );
}
