"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { isRegionId, type RegionId } from "./graph";

export type View = "world" | RegionId;

export const FADE_MS = 180;

export function readView(): View {
  const h = window.location.hash.slice(1);
  return isRegionId(h) ? h : "world";
}

let pendingOpen: string | null = null;

/**
 * Navigate to a view by setting the URL hash (#world, #data, #people, #society).
 * `openId` reopens that experience's drawer once the new view is built
 * (the drawer's "On the map in" jump between regions).
 */
export function go(view: View, openId?: string): void {
  pendingOpen = openId ?? null;
  if (window.location.hash.slice(1) !== view) window.location.hash = view;
}

/** The experience a go() call asked to open, consumed once by the stage. */
export function takePendingOpen(): string | null {
  const id = pendingOpen;
  pendingOpen = null;
  return id;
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
