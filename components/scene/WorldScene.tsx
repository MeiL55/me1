"use client";

import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { useRef } from "react";
import type * as THREE from "three";
import { COPY } from "@/lib/copy";
import { graph, type Region, type RegionId } from "@/lib/graph";
import { go } from "@/lib/route";
import { Anchor, Label } from "./labels";
import { Board, Dashed } from "./parts";
import { useNoHover } from "@/lib/media";
import { useMotion, useStage } from "./stageContext";
import { Terrain } from "./terrains";

const LIFT = 0.28;
const PATHS: [RegionId, RegionId][] = [
  ["data", "people"],
  ["data", "society"],
  ["people", "society"],
];

export interface WorldProps {
  hover: RegionId | null;
  setHover: (id: RegionId | null) => void;
}

/** World view (3D): one board, three terrains, dashed paths between them. */
export function WorldScene({ hover, setHover }: WorldProps) {
  const at = Object.fromEntries(graph.regions.map((r) => [r.id, r.worldPosition])) as Record<
    RegionId,
    [number, number]
  >;
  return (
    <>
      <Board w={13} d={13} />
      {PATHS.map(([a, b]) => (
        <Dashed key={a + b} a={[at[a][0], 0.03, at[a][1]]} b={[at[b][0], 0.03, at[b][1]]} color={0xa49f94} opacity={0.8} />
      ))}
      {graph.regions.map((r) => (
        <RegionTerrain key={r.id} region={r} hovered={hover === r.id} setHover={setHover} />
      ))}
    </>
  );
}

function RegionTerrain({
  region: r,
  hovered,
  setHover,
}: {
  region: Region;
  hovered: boolean;
  setHover: (id: RegionId | null) => void;
}) {
  const stage = useStage();
  const group = useRef<THREE.Group>(null);
  const reduced = useMotion();

  // Hovered terrain eases up by LIFT (snaps under reduced motion); its label anchor rides along.
  useFrame(() => {
    const g = group.current;
    if (g) g.position.y += ((hovered ? LIFT : 0) - g.position.y) * (reduced ? 1 : 0.15);
  });

  return (
    <group
      ref={group}
      position={[r.worldPosition[0], 0, r.worldPosition[1]]}
      onPointerOver={(e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        setHover(r.id);
        stage.setPointer(true);
      }}
      onPointerOut={() => {
        setHover(null);
        stage.setPointer(false);
      }}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        e.stopPropagation();
        if (!stage.wasDrag()) go(r.id);
      }}
    >
      <Terrain scene={r.scene} />
      <Anchor id={`region:${r.id}`} position={[r.labelOffset[0], 0, r.labelOffset[1]]} />
    </group>
  );
}

/**
 * World view (HTML): one label per region, below its anchor.
 * Labels stay hidden so they don't cover the terrains; hovering a terrain
 * (or focusing its label with the keyboard) shows it. Touch screens can't
 * hover, so there the labels are always shown.
 */
export function WorldLabels({ hover, setHover }: WorldProps) {
  const stage = useStage();
  const noHover = useNoHover();
  return (
    <>
      {graph.regions.map((r) => {
        const on = hover === r.id;
        return (
          <Label key={r.id} id={`region:${r.id}`} mode="below" off={8} shown={on || noHover}>
            <button
              type="button"
              onClick={() => {
                if (!stage.wasDrag()) go(r.id);
              }}
              onPointerEnter={() => setHover(r.id)}
              onPointerLeave={() => setHover(null)}
              onFocus={() => setHover(r.id)}
              onBlur={() => setHover(null)}
              className={`rounded-xl border-[1.5px] border-ink px-3.5 py-2 text-center transition-colors duration-150 ${
                on ? "bg-ink text-paper" : "bg-card text-ink"
              }`}
            >
              <b className="flex items-center justify-center gap-2 font-display text-base font-semibold">
                <i className="size-2.5 rounded-full" style={{ background: r.color }} />
                {r.name}
              </b>
              <span className={`text-[13px] ${on ? "opacity-75" : "text-muted"}`}>
                {r.terrain} · {COPY.places(r.nodes.length)}
              </span>
            </button>
          </Label>
        );
      })}
    </>
  );
}
