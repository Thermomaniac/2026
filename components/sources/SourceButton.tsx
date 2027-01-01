import { Button } from "@/components/button/Button";
import type { ScreenId } from "@/content/types";
import s from "./trigger.module.css";

/** The one way into a screen's sources. SourcePanel catches the click; without JavaScript it is a link. */
export function SourceButton({ screen, className = "" }: { screen: ScreenId; className?: string }) {
  return <Button variant="ghost" size="sm" icon="plus" className={`${s.trigger} ${className}`} href={`/sources#${screen}`} data-source={screen} aria-haspopup="dialog">Source &amp; plain summary</Button>;
}
