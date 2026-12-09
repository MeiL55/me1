"use client";

import type { SceneId } from "@/lib/graph";
import { Part, Tree } from "./parts";

// Terrain builders ported from the demo's SCN.peaks / farm / village.
// `mini` drops the trees (used for the corner miniature in the region view).

type TerrainProps = { mini?: boolean };

const PEAKS: [number, number, number, number][] = [
  [0, 0, 1.1, 2.5],
  [-1.15, 0.45, 0.8, 1.6],
  [1.0, 0.5, 0.85, 1.85],
  [0.3, -1.0, 0.72, 1.45],
  [-0.7, -0.85, 0.6, 1.15],
];

export function Peaks({ mini }: TerrainProps) {
  return (
    <>
      <Part geo={["cyl", 2.6, 2.8, 0.12, 7]} color={0xdfe4e8} position={[0, 0.06, 0]} />
      {PEAKS.map(([x, z, r, h], i) => (
        <group key={i}>
          <Part geo={["cone", r, h, 6]} color={0x8e97a1} position={[x, 0.12 + h / 2, z]} />
          <Part geo={["cone", r * 0.42, h * 0.42, 6]} color={0xffffff} position={[x, 0.12 + h - h * 0.21, z]} />
        </group>
      ))}
      {!mini && (
        <>
          <Tree x={1.7} z={1.2} s={0.8} />
          <Tree x={-1.9} z={1.0} s={0.7} />
          <Tree x={1.9} z={-0.6} s={0.7} />
        </>
      )}
    </>
  );
}

export function Farm({ mini }: TerrainProps) {
  return (
    <>
      <Part geo={["box", 4.2, 0.12, 3.2]} color={0xc6dca8} position={[0, 0.06, 0]} />
      {Array.from({ length: 6 }, (_, i) => (
        <Part
          key={i}
          geo={["box", 2.1, 0.08, 0.24]}
          color={i % 2 ? 0x9cbf72 : 0xdcc47e}
          position={[-0.8, 0.16, -1.15 + i * 0.42]}
          edges={false}
        />
      ))}
      {/* barn */}
      <Part geo={["box", 0.9, 0.6, 0.7]} color={0xb9573f} position={[1.25, 0.42, -0.7]} />
      <Part geo={["prism", 0.9, 0.42]} color={0x6e4b3c} position={[1.25, 0.93, -0.7]} rotation={[0, Math.PI / 2, 0]} />
      {/* silo */}
      <Part geo={["cyl", 0.22, 0.22, 0.95, 10]} color={0xdcdad3} position={[1.85, 0.6, -0.75]} />
      <Part geo={["sph", 0.22, 10]} color={0xc9c6bc} position={[1.85, 1.07, -0.75]} />
      {/* fence */}
      {Array.from({ length: 7 }, (_, i) => (
        <Part key={i} geo={["box", 0.05, 0.22, 0.05]} color={0xa58a68} position={[-1.9 + i * 0.6, 0.23, 1.45]} edges={false} />
      ))}
      <Part geo={["box", 3.7, 0.04, 0.04]} color={0xa58a68} position={[-0.1, 0.3, 1.45]} edges={false} />
      {!mini && (
        <>
          <Tree x={1.4} z={0.6} />
          <Tree x={1.8} z={0.9} s={0.8} />
        </>
      )}
    </>
  );
}

const HOUSES: [number, number, number, number, number, number][] = [
  [-0.9, -0.6, 0.8, 0.6, 0xf1e6d6, 0xc0643f],
  [0.5, -0.9, 0.7, 0.7, 0xece5da, 0x7f8fa6],
  [1.1, 0.3, 0.6, 0.55, 0xf3ead9, 0xc0643f],
  [-0.8, 0.8, 0.65, 0.6, 0xe9dfcf, 0x9a7b5a],
  [0.2, 1.1, 0.55, 0.5, 0xf1e6d6, 0x7f8fa6],
];

export function Village({ mini }: TerrainProps) {
  return (
    <>
      <Part geo={["cyl", 2.3, 2.45, 0.12, 8]} color={0xe8dcc8} position={[0, 0.06, 0]} />
      {HOUSES.map(([x, z, w, d, c, rc], i) => (
        <group key={i}>
          <Part geo={["box", w, 0.48, d]} color={c} position={[x, 0.36, z]} />
          <Part geo={["roof", Math.max(w, d) * 0.76, 0.42]} color={rc} position={[x, 0.81, z]} />
        </group>
      ))}
      {/* well with water */}
      <Part geo={["cyl", 0.22, 0.22, 0.22, 10]} color={0xb7b2a8} position={[0.1, 0.23, 0.05]} />
      <Part geo={["cyl", 0.15, 0.15, 0.24, 10]} color={0x6d9fc4} position={[0.1, 0.24, 0.05]} edges={false} />
      {!mini && (
        <>
          <Tree x={-1.6} z={-0.1} s={0.8} />
          <Tree x={1.6} z={-0.7} s={0.8} />
        </>
      )}
    </>
  );
}

export function Terrain({ scene, mini }: { scene: SceneId; mini?: boolean }) {
  if (scene === "peaks") return <Peaks mini={mini} />;
  if (scene === "farm") return <Farm mini={mini} />;
  return <Village mini={mini} />;
}
