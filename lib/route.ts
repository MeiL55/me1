"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { isRegionId, type RegionId } from "./graph";

export type View = "world" | RegionId;

export const FADE_MS = 180;

export function readView(): View {
  const h = window.location.hash.slice(1);
  return isRegionId(h) ? h : "world";
}

/** Navigate to a view by setting the URL hash (#world, #data, #people, #society). */
export function go(view: View): void {
  if (window.location.hash.slice(1) !== view) window.location.hash = view;
}

function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * The view currently shown on the stage. On a hash change the stage fades out
 * for FADE_MS, then the new view is shown (as in the demo's route()).
 * The first read happens before paint, so a shared #data link never flashes the world view.
 */
export function useRoutedView(): { view: View; fading: boolean } {
  const [view, setView] = useState<View>("world");
  const [fading, setFading] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useLayoutEffect(() => {
    setView(readView());
  }, []);

  useEffect(() => {
    const onHash = () => {
      clearTimeout(timer.current);
      if (prefersReducedMotion()) {
        setView(readView());
        return;
      }
      setFading(true);
      timer.current = setTimeout(() => {
        setView(readView());
        setFading(false);
      }, FADE_MS);
    };
    window.addEventListener("hashchange", onHash);
    return () => {
      window.removeEventListener("hashchange", onHash);
      clearTimeout(timer.current);
    };
  }, []);

  return { view, fading };
}

export function scrollToMap(): void {
  document
    .getElementById("map")
    ?.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth" });
}
