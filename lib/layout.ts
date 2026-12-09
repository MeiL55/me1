import type { Region } from "./graph";

// Close-up layout rules from the skill ("Layout rules in the close-up").

/** Mei sits slightly in front of centre. */
export const MEI_POS: [number, number] = [0.75 / Math.SQRT2, 0.75 / Math.SQRT2];

/** Edge labels sit this far along the line from Mei to the experience. */
export const EDGE_LABEL_T = 0.6;

/** One corner miniature of the region's terrain. */
export const MINIATURE = { x: -5.1, z: 5.1, scale: 0.34 };

export interface NodePlacement {
  id: string;
  edgeLabel: string;
  x: number;
  z: number;
  /** Back half of the board (v < -0.5): the label sits above the model, otherwise below the pedestal. */
  back: boolean;
}

/**
 * Experiences go on an ellipse in screen-aligned coordinates u (horizontal) and
 * v (depth), then convert to world: x = (u+v)/√2, z = (v−u)/√2.
 */
export function layoutRegion(region: Region, narrow: boolean): NodePlacement[] {
  const n = region.nodes.length;
  const a0 = n === 2 ? Math.PI : n === 4 ? -Math.PI / 4 : -Math.PI / 2;
  const rk = n === 2 ? 0.82 : 1;
  const ru = narrow ? 4.0 : 5.3;
  const rv = narrow ? 4.9 : 4.6;
  return region.nodes.map((nd, i) => {
    const a = a0 + (i * 2 * Math.PI) / n;
    const u = Math.cos(a) * ru * rk;
    const v = Math.sin(a) * rv + 0.3;
    return {
      id: nd.experience,
      edgeLabel: nd.edgeLabel,
      x: (u + v) / Math.SQRT2,
      z: (v - u) / Math.SQRT2,
      back: v < -0.5,
    };
  });
}
