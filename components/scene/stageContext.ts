"use client";

import { createContext, useContext } from "react";
import type * as THREE from "three";

export type LabelMode = "below" | "above" | "center";

/**
 * Ties HTML labels (rendered in the DOM, outside the canvas) to 3D anchors
 * (registered from inside the scene). <LabelPlacer> projects every anchor once
 * per frame and moves its label there, like the demo's label() + place().
 */
export class LabelRegistry {
  anchors = new Map<string, THREE.Object3D>();
  labels = new Map<string, { el: HTMLElement; mode: LabelMode; off: number }>();

  setAnchor(id: string, obj: THREE.Object3D | null) {
    if (obj) this.anchors.set(id, obj);
    else this.anchors.delete(id);
  }

  setLabel(id: string, el: HTMLElement | null, mode: LabelMode, off: number) {
    if (el) this.labels.set(id, { el, mode, off });
    else this.labels.delete(id);
  }
}

/**
 * What <WirePlacer> needs to draw the skill wires each frame (demo: drawWires()).
 * The DOM side registers elements; Stage syncs the per-render state.
 */
export class WireRegistry {
  svg: SVGSVGElement | null = null;
  root: HTMLElement | null = null;
  chips = new Map<string, HTMLElement>();
  nodes: { id: string; skills: string[]; dim: boolean; above: boolean }[] = [];
  hoverNode: string | null = null;
  activeSkill: string | null = null;

  setChip(skill: string, el: HTMLElement | null) {
    if (el) this.chips.set(skill, el);
    else this.chips.delete(skill);
  }
}

export interface StageApi {
  /** True if the pointer gesture that produced this click was a drag (moved over 4px). */
  wasDrag(): boolean;
  /** Show the pointer cursor over something clickable (grab otherwise). */
  setPointer(on: boolean): void;
  labels: LabelRegistry;
  wires: WireRegistry;
}

export const StageContext = createContext<StageApi | null>(null);

export function useStage(): StageApi {
  const s = useContext(StageContext);
  if (!s) throw new Error("useStage must be used inside <Stage>");
  return s;
}

/** True when the user prefers reduced motion: idle animations pause, eases snap. */
export const MotionContext = createContext(false);
export const useMotion = () => useContext(MotionContext);
