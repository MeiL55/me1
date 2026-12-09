"use client";

import { useFrame } from "@react-three/fiber";
import { useCallback, type ReactNode } from "react";
import * as THREE from "three";
import { useStage, type LabelMode } from "./stageContext";

type Vec3 = [number, number, number];

/** Inside the scene: an invisible point that a DOM label with the same id follows. */
export function Anchor({ id, position }: { id: string; position: Vec3 }) {
  const { labels } = useStage();
  const ref = useCallback((o: THREE.Object3D | null) => labels.setAnchor(id, o), [labels, id]);
  return <object3D ref={ref} position={position} />;
}

const tmp = new THREE.Vector3();

/** Inside the canvas, after the scene: moves every registered label onto its projected anchor. */
export function LabelPlacer() {
  const { labels } = useStage();
  useFrame(({ camera, size }) => {
    for (const [id, L] of labels.labels) {
      const a = labels.anchors.get(id);
      if (!a) continue;
      a.getWorldPosition(tmp).project(camera);
      const x = ((tmp.x + 1) / 2) * size.width;
      const y = ((1 - tmp.y) / 2) * size.height;
      const at = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
      L.el.style.transform =
        L.mode === "center"
          ? `${at} translate(-50%,-50%)`
          : L.mode === "above"
            ? `${at} translate(-50%,-100%) translateY(${L.off}px)`
            : `${at} translate(-50%,${L.off}px)`;
      L.el.style.visibility = "visible";
    }
  });
  return null;
}

/** Outside the canvas: the layer every label lives in (demo: #labels). */
export function LabelLayer({ children }: { children: ReactNode }) {
  return <div className="pointer-events-none absolute inset-0 z-[2] overflow-hidden">{children}</div>;
}

/** One HTML label. `off` is the pixel offset from the anchor (demo: label(..., mode, off)). */
export function Label({
  id,
  mode,
  off = 0,
  children,
}: {
  id: string;
  mode: LabelMode;
  off?: number;
  children: ReactNode;
}) {
  const { labels } = useStage();
  const ref = useCallback(
    (el: HTMLDivElement | null) => labels.setLabel(id, el, mode, off),
    [labels, id, mode, off],
  );
  return (
    <div
      ref={ref}
      className="pointer-events-auto absolute top-0 left-0 whitespace-nowrap will-change-transform"
      style={{ visibility: "hidden" }}
    >
      {children}
    </div>
  );
}
