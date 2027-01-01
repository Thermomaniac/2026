"use client";

import { useEffect } from "react";

/** Not every browser opens a closed section when a link points inside it. */
export function Reveal() {
  useEffect(() => {
    const reveal = () => {
      const target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
      if (!target) return;
      for (let box = target.closest("details"); box; box = box.parentElement!.closest("details")) box.open = true;
      target.scrollIntoView();
    };
    reveal();
    window.addEventListener("hashchange", reveal);
    return () => window.removeEventListener("hashchange", reveal);
  }, []);
  return null;
}
