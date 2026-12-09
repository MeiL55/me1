"use client";

import { useSyncExternalStore } from "react";

/** Live result of a CSS media query (false during prerendering). */
export function useMedia(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const mq = window.matchMedia(query);
      mq.addEventListener("change", onChange);
      return () => mq.removeEventListener("change", onChange);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

export const useReducedMotion = () => useMedia("(prefers-reduced-motion: reduce)");
/** Touch screens: nothing can hover, so hover-only UI must show by default. */
export const useNoHover = () => useMedia("(hover: none)");

let webgl: boolean | undefined;
/** Whether this browser can create a WebGL context (null during prerendering). */
export function useWebGL(): boolean | null {
  return useSyncExternalStore(
    noop,
    () => (webgl ??= probeWebGL()),
    () => null,
  );
}
const noop = () => () => {};

function probeWebGL(): boolean {
  try {
    const c = document.createElement("canvas");
    return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl")));
  } catch {
    return false;
  }
}
