import type { CSSProperties, ReactNode } from "react";
import { Button } from "@/components/button/Button";
import { Beat, Opening, Scene, Words } from "@/components/stage/Beat";
import { CLOSING } from "@/content/copy";
import { RIP } from "@/scene/journey";
import { Travel } from "./Travel";
import s from "./closing.module.css";

/** The words are also printed on both halves of the torn page. Those copies are only for the eye and the pointer. */
const Last = ({ copy }: { copy?: boolean }) => (
  <>
    <h2 id={copy ? undefined : "closing-title"}><Words>{CLOSING.headline}</Words></h2>
    <p>{CLOSING.line}</p>
    <Button variant="solid" size="lg" icon="down" href="#card" tabIndex={copy ? -1 : undefined}>{CLOSING.card}</Button>
  </>
);

/** The storm comes back. Then the page tears along its middle, and the card studio is behind it. */
export function Closing() {
  return (
    <>
      <Scene name="closing" label="closing-title">
        <Opening part="three" time="-0.3 0 0.4 0.6" />
        <Beat time="0.55 0.95 2.1 2.2" className={s.closing}><Last /></Beat>
      </Scene>
      <div data-scene="closing" aria-hidden="true">
        {["upper", "lower"].map((half) => (
          <div key={half} data-half={half} className={s.half}>
            <i className={s.rim} />
            <div className={s.face}><canvas width={0} height={0} /><Beat time="0.55 0.95 98 99" className={s.closing}><Last copy /></Beat>{half === "upper" && <i className={s.mist} />}</div>
          </div>
        ))}
      </div>
      <Travel />
    </>
  );
}

/** What lies behind the torn page. It stands still under it until the halves are gone, and then scrolls on like any section. */
export function Under({ children }: { children: ReactNode }) {
  return <div id="card" data-studio="" className={s.under} style={{ "--rip": +(RIP.to - RIP.from).toFixed(2) } as CSSProperties}>{children}</div>;
}
