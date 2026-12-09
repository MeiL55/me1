"use client";

import type { ThreeEvent } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import type * as THREE from "three";
import { experienceById, graph, type Region } from "@/lib/graph";
import { EDGE_LABEL_T, MEI_POS, MINIATURE, type NodePlacement } from "@/lib/layout";
import { Anchor, Label } from "./labels";
import { Bust, Model } from "./models";
import { Board, Dashed, Pedestal } from "./parts";
import { useStage } from "./stageContext";
import { Terrain } from "./terrains";

export interface RegionProps {
  region: Region;
  placements: NodePlacement[];
  /** Experiences whose label gets a ring: the hovered one, or every user of the active skill. */
  highlighted: Set<string>;
  /** Experiences with none of the active tags. */
  dimmed: Set<string>;
  /** The experience under the pointer (drives the hover animations). */
  hoverNode: string | null;
  setHover: (id: string | null) => void;
  onOpen: (id: string) => void;
}

const DIM_OPACITY = 0.15;

const MEI_COLOR = 0x8a80d6; // edges from Mei
const LINK_COLOR = 0xb3ad9f; // links between experiences
const MODEL_SCALE = 1.15;
const BUST_SCALE = 1.3;

/** Region close-up (3D): board, Mei, one pedestal per experience, edges, links, terrain miniature. */
export function RegionScene({ region, placements, dimmed, hoverNode, setHover, onOpen }: RegionProps) {
  const [mx, mz] = MEI_POS;
  const at = new Map(placements.map((p) => [p.id, p]));
  return (
    <>
      <Board w={12} d={12} />

      <group position={[mx, 0, mz]}>
        <Pedestal />
        <group position={[0, 0.08, 0]} scale={BUST_SCALE}>
          <Bust />
        </group>
        <Anchor id="mei" position={[0, 0, 0]} />
      </group>

      {placements.map((p) => (
        <group key={p.id}>
          <Dashed a={[mx, 0.05, mz]} b={[p.x, 0.05, p.z]} color={MEI_COLOR} />
          <Anchor
            id={`edge:${p.id}`}
            position={[mx + (p.x - mx) * EDGE_LABEL_T, 0.05, mz + (p.z - mz) * EDGE_LABEL_T]}
          />
          <ExperienceNode
            placement={p}
            dim={dimmed.has(p.id)}
            hovered={hoverNode === p.id}
            setHover={setHover}
            onOpen={onOpen}
          />
        </group>
      ))}

      {region.links.map((l) => {
        const a = at.get(l.from)!;
        const b = at.get(l.to)!;
        return (
          <group key={l.from + l.to}>
            <Dashed a={[a.x, 0.05, a.z]} b={[b.x, 0.05, b.z]} color={LINK_COLOR} opacity={0.8} />
            <Anchor id={`link:${l.from}:${l.to}`} position={[(a.x + b.x) / 2, 0.05, (a.z + b.z) / 2]} />
          </group>
        );
      })}

      <group position={[MINIATURE.x, 0, MINIATURE.z]} scale={MINIATURE.scale}>
        <Terrain scene={region.scene} mini />
      </group>
    </>
  );
}

function ExperienceNode({
  placement: p,
  dim,
  hovered,
  setHover,
  onOpen,
}: {
  placement: NodePlacement;
  dim: boolean;
  hovered: boolean;
  setHover: (id: string | null) => void;
  onOpen: (id: string) => void;
}) {
  const stage = useStage();
  const group = useRef<THREE.Group>(null);

  // Tag filter: fade everything on this pedestal (meshes, outlines, sprites) to 15%.
  useEffect(() => {
    group.current?.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.Material | undefined;
      if (!m || Array.isArray(m)) return;
      m.userData.baseOpacity ??= m.opacity;
      m.opacity = dim ? DIM_OPACITY : m.userData.baseOpacity;
    });
  }, [dim]);

  return (
    <group
      ref={group}
      position={[p.x, 0, p.z]}
      onPointerOver={(e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        setHover(p.id);
        stage.setPointer(true);
      }}
      onPointerOut={() => {
        setHover(null);
        stage.setPointer(false);
      }}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        e.stopPropagation();
        if (!stage.wasDrag()) onOpen(p.id);
      }}
    >
      <Pedestal />
      <group position={[0, 0.08, 0]} scale={MODEL_SCALE}>
        <Model id={experienceById(p.id).model.id} hovered={hovered} dim={dim} />
      </group>
      {/* Label anchor: above the model in the back half, otherwise at the pedestal. */}
      <Anchor id={`node:${p.id}`} position={[0, p.back ? 1.75 : 0, 0]} />
      {/* Where skill wires end (step 4). */}
      <Anchor id={`top:${p.id}`} position={[0, 1.5, 0]} />
    </group>
  );
}

/** Region close-up (HTML): Mei's pill, experience labels, edge labels, link labels. */
export function RegionLabels({ region, placements, highlighted, dimmed, setHover, onOpen }: RegionProps) {
  const stage = useStage();
  return (
    <>
      <Label id="mei" mode="below" off={30} interactive={false}>
        <span className="rounded-[9px] bg-person px-[13px] py-[5px] font-display text-[15px] font-semibold text-white">
          {graph.person.label}
        </span>
      </Label>

      {placements.map((p) => {
        const e = experienceById(p.id);
        const on = highlighted.has(p.id);
        return (
          <Label key={p.id} id={`node:${p.id}`} mode={p.back ? "above" : "below"} off={p.back ? -6 : 30}>
            <button
              type="button"
              onClick={() => {
                if (!stage.wasDrag()) onOpen(p.id);
              }}
              onPointerEnter={() => setHover(p.id)}
              onPointerLeave={() => setHover(null)}
              onFocus={() => setHover(p.id)}
              onBlur={() => setHover(null)}
              className={`rounded-[10px] px-[11px] pt-1.5 pb-[7px] text-center text-[12.5px] leading-[1.3] text-white transition-[opacity,box-shadow] duration-200 max-[700px]:px-2 max-[700px]:py-[5px] ${
                dimmed.has(p.id) ? "opacity-[.22]" : ""
              }`}
              style={{
                background: region.color,
                boxShadow: on ? `0 0 0 3px var(--bg), 0 0 0 5px ${region.color}` : undefined,
              }}
            >
              <b className="block text-sm font-semibold max-[700px]:hidden">{e.title}</b>
              <span className="opacity-[.88] max-[700px]:block max-[700px]:text-xs max-[700px]:font-semibold max-[700px]:opacity-100">
                {e.shortLabel}
              </span>
              <em className="mt-[5px] flex justify-center gap-1 not-italic max-[700px]:hidden">
                {e.tags.map((t) => (
                  <span
                    key={t}
                    className="inline-block rounded-full bg-white px-[7px] py-px text-[11.5px] font-semibold"
                    style={{ color: graph.tags[t].color }}
                  >
                    {graph.tags[t].label}
                  </span>
                ))}
              </em>
            </button>
          </Label>
        );
      })}

      {placements.map((p) => (
        <Label key={p.id} id={`edge:${p.id}`} mode="center" interactive={false}>
          <span className="rounded-lg bg-(--edge-bg) px-2 py-0.5 text-[12.5px] text-(--edge-ink) max-[700px]:hidden">
            {p.edgeLabel}
          </span>
        </Label>
      ))}

      {region.links.map((l) => (
        <Label key={l.from + l.to} id={`link:${l.from}:${l.to}`} mode="center" interactive={false}>
          <span className="rounded-lg bg-(--link-bg) px-2 py-0.5 text-[12.5px] text-muted italic max-[700px]:hidden">
            {l.label}
          </span>
        </Label>
      ))}
    </>
  );
}
