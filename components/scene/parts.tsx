"use client";

import { useEffect, useMemo, type Ref } from "react";
import * as THREE from "three";

// Building blocks ported from the demo: add(), G.*, dashed(), tree(), board(), pedestal().

export type GeoSpec =
  | ["box", number, number, number]
  | ["cyl", number, number, number, number?]
  | ["cone", number, number, number?]
  | ["sph", number, number?]
  | ["prism", number, number]
  | ["roof", number, number]
  | ["dodeca", number]
  | ["dome", number];

interface CachedGeo {
  geo: THREE.BufferGeometry;
  edges: THREE.EdgesGeometry;
}

// Geometries are shared by every mesh with the same spec and live for the whole session.
const geoCache = new Map<string, CachedGeo>();

function buildGeo(spec: GeoSpec): THREE.BufferGeometry {
  switch (spec[0]) {
    case "box":
      return new THREE.BoxGeometry(spec[1], spec[2], spec[3]);
    case "cyl":
      return new THREE.CylinderGeometry(spec[1], spec[2], spec[3], spec[4] ?? 10);
    case "cone":
      return new THREE.ConeGeometry(spec[1], spec[2], spec[3] ?? 6);
    case "sph": {
      const s = spec[2] ?? 10;
      return new THREE.SphereGeometry(spec[1], s, Math.max(6, s - 2));
    }
    case "prism": {
      // 3-sided cylinder lying along z with its ridge up: gable roofs
      const g = new THREE.CylinderGeometry(spec[2], spec[2], spec[1], 3);
      g.rotateX(-Math.PI / 2);
      return g;
    }
    case "roof": {
      // 4-sided cone turned 45°: pyramid roofs
      const g = new THREE.ConeGeometry(spec[1], spec[2], 4);
      g.rotateY(Math.PI / 4);
      return g;
    }
    case "dodeca":
      return new THREE.DodecahedronGeometry(spec[1], 0);
    case "dome":
      return new THREE.SphereGeometry(spec[1], 12, 8, 0, Math.PI * 2, 0, Math.PI / 2);
  }
}

export function getGeo(spec: GeoSpec): CachedGeo {
  const key = spec.join(",");
  let c = geoCache.get(key);
  if (!c) {
    const geo = buildGeo(spec);
    c = { geo, edges: new THREE.EdgesGeometry(geo, 30) };
    geoCache.set(key, c);
  }
  return c;
}

export const EDGE_COLOR = 0x5f5b53;
export const EDGE_OPACITY = 0.35;
const noRaycast = () => null;

type Vec3 = [number, number, number];

export interface PartProps {
  geo: GeoSpec | THREE.BufferGeometry;
  color: number;
  position?: Vec3;
  rotation?: Vec3;
  scale?: number | Vec3;
  /** Thin grey outline, on by default (demo: add(..., edges !== false)). */
  edges?: boolean;
  ref?: Ref<THREE.Mesh>;
}

/** One flat-shaded mesh with the sketchy edge outline. */
export function Part({ geo, color, position, rotation, scale, edges = true, ref }: PartProps) {
  const { geometry, edgeGeometry, owned } = useMemo(() => {
    if (Array.isArray(geo)) {
      const c = getGeo(geo);
      return { geometry: c.geo, edgeGeometry: c.edges, owned: false };
    }
    return { geometry: geo, edgeGeometry: new THREE.EdgesGeometry(geo, 30), owned: true };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [Array.isArray(geo) ? geo.join(",") : geo]);

  useEffect(() => () => void (owned && edgeGeometry.dispose()), [owned, edgeGeometry]);

  return (
    <mesh ref={ref} geometry={geometry} position={position} rotation={rotation} scale={scale}>
      <meshLambertMaterial color={color} flatShading transparent />
      {edges && (
        <lineSegments geometry={edgeGeometry} raycast={noRaycast}>
          <lineBasicMaterial color={EDGE_COLOR} transparent opacity={EDGE_OPACITY} />
        </lineSegments>
      )}
    </mesh>
  );
}

/** A straight dashed line (demo: dashed()). */
export function Dashed({ a, b, color, opacity = 0.9 }: { a: Vec3; b: Vec3; color: number; opacity?: number }) {
  const key = [...a, ...b].join(",");
  const line = useMemo(() => {
    const g = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(...a), new THREE.Vector3(...b)]);
    const l = new THREE.Line(
      g,
      new THREE.LineDashedMaterial({ color, dashSize: 0.16, gapSize: 0.11, transparent: true, opacity }),
    );
    l.computeLineDistances();
    l.raycast = noRaycast;
    return l;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, color, opacity]);
  useEffect(
    () => () => {
      line.geometry.dispose();
      (line.material as THREE.Material).dispose();
    },
    [line],
  );
  return <primitive object={line} />;
}

/** Small pine tree (demo: tree()). */
export function Tree({ x, z, s = 1 }: { x: number; z: number; s?: number }) {
  return (
    <>
      <Part geo={["cyl", 0.05 * s, 0.06 * s, 0.25 * s, 6]} color={0x8a6a4c} position={[x, 0.12 + 0.12 * s, z]} edges={false} />
      <Part geo={["cone", 0.26 * s, 0.7 * s, 6]} color={0x6f9a55} position={[x, 0.12 + 0.25 * s + 0.35 * s, z]} />
    </>
  );
}

/** White disc every node stands on (demo: pedestal()). */
export function Pedestal() {
  return <Part geo={["cyl", 0.95, 0.95, 0.08, 36]} color={0xfbfaf7} position={[0, 0.04, 0]} />;
}

/** White slab on a darker base (demo: board()). */
export function Board({ w, d }: { w: number; d: number }) {
  return (
    <>
      <Part geo={["box", w, 0.3, d]} color={0xf9f8f4} position={[0, -0.15, 0]} />
      <Part geo={["box", w + 0.12, 0.28, d + 0.12]} color={0xd9d6cc} position={[0, -0.44, 0]} />
    </>
  );
}
