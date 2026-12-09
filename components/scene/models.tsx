"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type FC, type Ref } from "react";
import * as THREE from "three";
import { Dashed, Part } from "./parts";
import { useMotion } from "./stageContext";

// One component per model, ported from the demo's MODELS.* builders.
// The shape and animation of each is specified in graph.json (experiences[].model).
// Never brand logos: generic objects that suggest the work.

export interface ModelProps {
  /** The pointer is on this experience (model or label). */
  hovered: boolean;
  /** Dimmed by the tag filter. */
  dim: boolean;
}

type Vec3 = [number, number, number];
type MeshRefs = React.RefObject<(THREE.Mesh | null)[]>;
const setAt = (refs: MeshRefs, i: number) => (el: THREE.Mesh | null) => {
  refs.current[i] = el;
};
const emissive = (m: THREE.Mesh | null, hex: number) =>
  ((m?.material as THREE.MeshLambertMaterial | undefined)?.emissive.setHex(hex));

/**
 * Per-model animation clock. Under prefers-reduced-motion the idle animations
 * pause: time only advances while the experience is hovered.
 */
function useAnim(hovered: boolean, cb: (t: number, dt: number) => void) {
  const reduced = useMotion();
  const t = useRef(0);
  useFrame((_, dt) => {
    const step = hovered || !reduced ? dt : 0;
    t.current += step;
    cb(t.current, step);
  });
}

/* ---------- small shared props ---------- */

/** Capsule person with a skin-tone head and a dark hair cap (demo: person()). */
function Person({ x, z, c, s = 1 }: { x: number; z: number; c: number; s?: number }) {
  return (
    <>
      <Part geo={["cyl", 0.08 * s, 0.13 * s, 0.34 * s, 8]} color={c} position={[x, 0.17 * s, z]} />
      <Part geo={["sph", 0.1 * s, 10]} color={0xf0d6bf} position={[x, 0.44 * s, z]} />
      <Part
        geo={["sph", 0.105 * s, 8]}
        color={0x3b2a22}
        position={[x, 0.47 * s, z - 0.02 * s]}
        scale={[1, 0.7, 1]}
        edges={false}
      />
    </>
  );
}

/* ---------- canvas-drawn sprites (demo: sprite() + DRAW) ---------- */

type Draw = (x: CanvasRenderingContext2D, W: number, H: number) => void;

function bodyFont(): string {
  const inter = getComputedStyle(document.documentElement).getPropertyValue("--font-inter").trim();
  return `${inter ? inter + ", " : ""}Inter, "PingFang SC", "Noto Sans SC", sans-serif`;
}

const DRAW = {
  heart: ((x, W, H) => {
    x.fillStyle = "#e0566b";
    x.beginPath();
    x.moveTo(W / 2, H * 0.88);
    x.bezierCurveTo(W * 0.02, H * 0.5, W * 0.14, H * 0.04, W / 2, H * 0.3);
    x.bezierCurveTo(W * 0.86, H * 0.04, W * 0.98, H * 0.5, W / 2, H * 0.88);
    x.fill();
  }) as Draw,
  bubble: ((x, W, H) => {
    x.fillStyle = "#fff";
    x.strokeStyle = "#5b6b80";
    x.lineWidth = 7;
    x.beginPath();
    x.ellipse(W / 2, H * 0.42, W * 0.42, H * 0.32, 0, 0, Math.PI * 2);
    x.moveTo(W * 0.3, H * 0.68);
    x.lineTo(W * 0.22, H * 0.95);
    x.lineTo(W * 0.46, H * 0.73);
    x.fill();
    x.stroke();
    x.fillStyle = "#5b6b80";
    for (const p of [0.36, 0.5, 0.64]) {
      x.beginPath();
      x.arc(W * p, H * 0.42, W * 0.04, 0, Math.PI * 2);
      x.fill();
    }
  }) as Draw,
  check: ((x, W, H) => {
    x.fillStyle = "#3d7a4f";
    x.beginPath();
    x.arc(W / 2, H / 2, W * 0.44, 0, Math.PI * 2);
    x.fill();
    x.strokeStyle = "#fff";
    x.lineWidth = W * 0.1;
    x.lineCap = "round";
    x.lineJoin = "round";
    x.beginPath();
    x.moveTo(W * 0.28, H * 0.52);
    x.lineTo(W * 0.44, H * 0.67);
    x.lineTo(W * 0.72, H * 0.36);
    x.stroke();
  }) as Draw,
  text:
    (t: string, col: string): Draw =>
    (x, W, H) => {
      x.fillStyle = col;
      x.font = `700 ${Math.round(H * 0.62)}px ${bodyFont()}`;
      x.textAlign = "center";
      x.textBaseline = "middle";
      x.fillText(t, W / 2, H * 0.54);
    },
};

function Sprite({
  draw,
  w,
  h,
  position,
  onTop = false,
  ref,
}: {
  draw: Draw;
  w: number;
  h: number;
  position?: Vec3;
  /** Always drawn over the model (text on the speech bubbles). */
  onTop?: boolean;
  ref?: Ref<THREE.Sprite>;
}) {
  const texture = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 160;
    c.height = Math.round((160 * h) / w);
    const paint = () => {
      const x = c.getContext("2d")!;
      x.clearRect(0, 0, c.width, c.height);
      draw(x, c.width, c.height);
    };
    paint();
    const t = new THREE.CanvasTexture(c);
    // Text drawn before the web font loads falls back; repaint once it has.
    document.fonts?.ready.then(() => {
      paint();
      t.needsUpdate = true;
    });
    return t;
  }, [draw, w, h]);
  useEffect(() => () => texture.dispose(), [texture]);
  return (
    // Every material in the scene is transparent (for tag-filter dimming), so three.js
    // sorts by object centre and the big board would paint over sprites drawn before it.
    // Draw sprites after the scene; they still depth-test unless onTop.
    <sprite ref={ref} position={position} scale={[w, h, 1]} renderOrder={onTop ? 5 : 2}>
      <spriteMaterial map={texture} transparent depthWrite={false} depthTest={!onTop} />
    </sprite>
  );
}

/** Sprites that rise and fade in a loop (demo: floaters()). */
function Floaters({
  items,
  base,
  rise,
  speed,
  hovered,
  dim,
}: {
  items: [Draw, number, number, number][];
  base: number;
  rise: number;
  speed: number;
} & ModelProps) {
  const refs = useRef<(THREE.Sprite | null)[]>([]);
  useAnim(hovered, (now) => {
    refs.current.forEach((o, i) => {
      if (!o) return;
      const f = (now * (hovered ? speed * 2 : speed) + i / items.length) % 1;
      o.position.y = base + f * rise;
      o.material.opacity = Math.sin(f * Math.PI) * (dim ? 0.15 : 1);
    });
  });
  return (
    <>
      {items.map(([draw, x, z, s], i) => (
        <Sprite
          key={i}
          draw={draw}
          w={s}
          h={s}
          position={[x, base, z]}
          ref={(el) => {
            refs.current[i] = el;
          }}
        />
      ))}
    </>
  );
}

/* ---------- cars (demo: car()) ---------- */

const carGeoCache = new Map<string, THREE.BufferGeometry>();
function cached(key: string, make: () => THREE.BufferGeometry) {
  let g = carGeoCache.get(key);
  if (!g) carGeoCache.set(key, (g = make()));
  return g;
}
function extrude(pts: number[][], depth: number) {
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))), {
    depth,
    bevelEnabled: false,
  });
  g.translate(0, 0, -depth / 2);
  return g;
}
const BODY = {
  sedan: [[-0.75, 0.14], [0.75, 0.14], [0.78, 0.28], [0.55, 0.34], [0.2, 0.55], [-0.25, 0.55], [-0.6, 0.38], [-0.78, 0.33]],
  suv: [[-0.75, 0.14], [0.75, 0.14], [0.78, 0.3], [0.55, 0.37], [0.2, 0.62], [-0.35, 0.62], [-0.66, 0.44], [-0.78, 0.36]],
};
const WINDOWS = {
  sedan: [[0.47, 0.36], [0.18, 0.52], [-0.24, 0.52], [-0.55, 0.38]],
  suv: [[0.47, 0.4], [0.18, 0.58], [-0.33, 0.58], [-0.6, 0.43]],
};

function Car({ z, kind, color }: { z: number; kind: "sedan" | "suv"; color: number }) {
  const body = cached(`body-${kind}`, () => extrude(BODY[kind], 0.6));
  const win = cached(`win-${kind}`, () => extrude(WINDOWS[kind], 0.62));
  const wheel = cached("wheel", () => new THREE.CylinderGeometry(0.14, 0.14, 0.64, 12).rotateX(Math.PI / 2));
  return (
    <>
      <Part geo={body} color={color} position={[0, 0, z]} />
      <Part geo={win} color={0x2b3138} position={[0, 0, z]} edges={false} />
      {[0.48, -0.48].map((x) => (
        <Part key={x} geo={wheel} color={0x222326} position={[x, 0.14, z]} edges={false} />
      ))}
      <Part geo={["box", 0.02, 0.05, 0.5]} color={0xfff4c8} position={[0.78, 0.26, z]} edges={false} />
    </>
  );
}

/* ---------- the models ---------- */

const CURL_ROWS: [number, number, number][] = [
  [0.98, 0.25, 2.3],
  [0.86, 0.27, 2.35],
  [0.74, 0.29, 2.2],
  [0.62, 0.31, 1.9],
  [0.5, 0.32, 1.5],
  [0.4, 0.33, 1.1],
];

/** Mei: white plaster bust with long, curly dark-brown hair. No animation. */
export function Bust() {
  const curls = useMemo(
    () =>
      CURL_ROWS.flatMap(([y, R, sp], row) => {
        const n = row < 2 ? 8 : 7;
        return Array.from({ length: n }, (_, i) => {
          const a = -sp + i * ((2 * sp) / (n - 1));
          return {
            r: 0.085 + row * 0.005,
            color: row % 2 ? 0x4a3429 : 0x3b2a22,
            pos: [Math.sin(a) * R, y + (i % 2) * 0.025, -Math.cos(a) * R] as Vec3,
          };
        });
      }),
    [],
  );
  return (
    <group rotation={[0, Math.PI / 4, 0]}>
      <Part geo={["box", 0.62, 0.14, 0.5]} color={0xdedbd2} position={[0, 0.07, 0]} />
      <Part geo={["cyl", 0.24, 0.36, 0.5, 10]} color={0xf1f0eb} position={[0, 0.39, 0]} />
      <Part geo={["cyl", 0.09, 0.11, 0.16, 8]} color={0xf1f0eb} position={[0, 0.71, 0]} />
      <Part geo={["sph", 0.24, 12]} color={0xf4f3ef} position={[0, 0.94, 0]} />
      <Part geo={["sph", 0.255, 10]} color={0x3b2a22} position={[0, 1.0, -0.03]} scale={[1.04, 0.74, 1.04]} edges={false} />
      {curls.map((c, i) => (
        <Part key={i} geo={["dodeca", c.r]} color={c.color} position={c.pos} edges={false} />
      ))}
    </group>
  );
}

/** Tesla: red sedan and white SUV; turns slowly, eases up to a fast spin on hover. */
const Tesla: FC<ModelProps> = ({ hovered }) => {
  const turn = useRef<THREE.Group>(null);
  const speed = useRef(0.15);
  useAnim(hovered, (_, dt) => {
    speed.current += ((hovered ? 2.8 : 0.15) - speed.current) * Math.min(1, dt * 4);
    if (turn.current) turn.current.rotation.y += speed.current * dt;
  });
  return (
    <group ref={turn}>
      <group scale={0.72}>
        <Car z={-0.42} kind="sedan" color={0xb8202e} />
        <Car z={0.42} kind="suv" color={0xeeeeea} />
      </group>
    </group>
  );
};

/** Amazon: warehouse with an open door; boxes ride the conveyor in, faster on hover. */
const Amazon: FC<ModelProps> = ({ hovered }) => {
  const boxes = useRef<(THREE.Mesh | null)[]>([]);
  useAnim(hovered, (now) => {
    boxes.current.forEach((b, i) => {
      if (b) b.position.x = 0.8 - ((now * (hovered ? 0.5 : 0.22) + i / 5) % 1) * 0.66;
    });
  });
  return (
    <>
      <Part geo={["box", 0.9, 0.6, 0.85]} color={0xd8ccb3} position={[-0.3, 0.3, 0]} />
      <Part geo={["prism", 0.9, 0.5]} color={0x8f7a5c} position={[-0.3, 0.82, 0]} rotation={[0, Math.PI / 2, 0]} />
      <Part geo={["box", 0.02, 0.34, 0.42]} color={0x34363a} position={[0.155, 0.17, 0]} edges={false} />
      <Part geo={["box", 0.64, 0.05, 0.3]} color={0x6f7378} position={[0.48, 0.2, 0]} />
      {[[0.22, 0.12], [0.22, -0.12], [0.74, 0.12], [0.74, -0.12]].map(([x, z]) => (
        <Part key={`${x}${z}`} geo={["box", 0.04, 0.18, 0.04]} color={0x6f7378} position={[x, 0.09, z]} edges={false} />
      ))}
      {Array.from({ length: 5 }, (_, i) => (
        <Part key={i} ref={setAt(boxes, i)} geo={["box", 0.15, 0.13, 0.15]} color={i % 2 ? 0xc8975a : 0xd4a86c} position={[0, 0.29, 0]} />
      ))}
    </>
  );
};

/** pgVectorize: database discs beside four columns; one row lights at a time, stepping up. */
const PG_COLS = [0x9cc3a8, 0xe7c27d, 0xe7a07c, 0xa8b9e0];
const PgVec: FC<ModelProps> = ({ hovered }) => {
  const cells = useRef<(THREE.Mesh | null)[]>([]);
  useAnim(hovered, (now) => {
    const row = Math.floor(now * (hovered ? 7 : 2.5)) % 6;
    cells.current.forEach((m, i) => emissive(m, i % 6 === row ? 0x4a4a4a : 0));
  });
  return (
    <>
      {[0.12, 0.32, 0.52].map((y, i) => (
        <Part key={y} geo={["cyl", 0.34, 0.34, 0.16, 16]} color={i === 1 ? 0x7fa1c4 : 0x6d8fb3} position={[-0.32, y, -0.05]} />
      ))}
      {PG_COLS.flatMap((color, c) =>
        Array.from({ length: 6 }, (_, r) => (
          <Part
            key={`${c}-${r}`}
            ref={setAt(cells, c * 6 + r)}
            geo={["box", 0.1, 0.08, 0.1]}
            color={color}
            position={[0.2 + c * 0.13, 0.07 + r * 0.1, 0.22]}
            edges={false}
          />
        )),
      )}
    </>
  );
};

/** Process Scheduling Simulator: CPU with 4 cores; round-robin glow, load bars rise and fall. */
const CORES = [[-0.15, -0.15], [0.15, -0.15], [0.15, 0.15], [-0.15, 0.15]];
const BAR_COLORS = [0xe7a07c, 0x9cc3a8, 0xe7c27d, 0xa8b9e0];
const Cpu: FC<ModelProps> = ({ hovered }) => {
  const cores = useRef<(THREE.Mesh | null)[]>([]);
  const bars = useRef<(THREE.Mesh | null)[]>([]);
  useAnim(hovered, (now) => {
    const k = Math.floor(now * (hovered ? 6 : 2)) % 4;
    cores.current.forEach((c, i) => emissive(c, i === k ? 0x9a5a20 : 0));
    bars.current.forEach((b, i) => {
      if (!b) return;
      const h = 0.15 + 0.35 * Math.abs(Math.sin(now * (hovered ? 3 : 1.2) + i));
      b.scale.y = h / 0.3;
      b.position.y = 0.22 + h / 2;
    });
  });
  const pins: Vec3[] = [];
  for (let i = 0; i < 5; i++) {
    const t = -0.28 + i * 0.14;
    pins.push([-0.38, 0.07, t], [0.38, 0.07, t]);
  }
  const pinsZ: Vec3[] = [];
  for (let i = 0; i < 5; i++) {
    const t = -0.28 + i * 0.14;
    pinsZ.push([t, 0.07, -0.38], [t, 0.07, 0.38]);
  }
  return (
    <>
      <Part geo={["box", 0.95, 0.06, 0.95]} color={0x2f4a3a} position={[0, 0.03, 0]} />
      <Part geo={["box", 0.7, 0.1, 0.7]} color={0x3a3f46} position={[0, 0.11, 0]} />
      {pins.map((p, i) => (
        <Part key={`x${i}`} geo={["box", 0.06, 0.02, 0.05]} color={0xc9b37a} position={p} edges={false} />
      ))}
      {pinsZ.map((p, i) => (
        <Part key={`z${i}`} geo={["box", 0.05, 0.02, 0.06]} color={0xc9b37a} position={p} edges={false} />
      ))}
      {CORES.map(([x, z], i) => (
        <Part key={i} ref={setAt(cores, i)} geo={["box", 0.24, 0.06, 0.24]} color={0x56606b} position={[x, 0.19, z]} />
      ))}
      {BAR_COLORS.map((c, i) => (
        <Part key={i} ref={setAt(bars, i)} geo={["box", 0.06, 0.3, 0.06]} color={c} position={[-0.3 + i * 0.2, 0.4, -0.5]} />
      ))}
    </>
  );
};

/** D2I Lab: video camera on a pole. No animation. */
const Camera: FC<ModelProps> = () => (
  <>
    <Part geo={["cyl", 0.05, 0.05, 0.8, 8]} color={0x9a9a96} position={[0, 0.4, 0]} />
    <Part geo={["box", 0.62, 0.32, 0.36]} color={0x7d8793} position={[0, 0.95, 0]} />
    <Part geo={["cyl", 0.12, 0.14, 0.18, 10]} color={0x3a3f46} position={[0.38, 0.95, 0]} rotation={[0, 0, Math.PI / 2]} />
    <Part geo={["sph", 0.08, 8]} color={0x9fd0e6} position={[0.48, 0.95, 0]} edges={false} />
    <Part geo={["box", 0.5, 0.04, 0.4]} color={0x9a9a96} position={[0, 0.02, 0]} />
  </>
);

/** Clayton Lab: domed civic building, a generic cloud above that bobs gently. */
const CLOUD: [number, number, number][] = [[0, 0, 0.17], [-0.17, -0.04, 0.13], [0.16, -0.05, 0.12], [0.05, 0.1, 0.12]];
const Civic: FC<ModelProps> = ({ hovered }) => {
  const cloud = useRef<THREE.Group>(null);
  useAnim(hovered, (now) => {
    if (cloud.current) cloud.current.position.y = 1.18 + Math.sin(now * 1.4) * 0.04;
  });
  return (
    <>
      <Part geo={["box", 1.1, 0.1, 0.75]} color={0xe6e0d2} position={[-0.1, 0.05, 0]} />
      <Part geo={["box", 0.86, 0.42, 0.42]} color={0xe9e4d8} position={[-0.1, 0.31, -0.08]} />
      {[-0.44, -0.24, 0.04, 0.24].map((x) => (
        <Part key={x} geo={["cyl", 0.05, 0.05, 0.42, 8]} color={0xf6f2ea} position={[x, 0.31, 0.2]} />
      ))}
      <Part geo={["box", 0.96, 0.08, 0.62]} color={0xdcd5c5} position={[-0.1, 0.56, 0]} />
      <Part geo={["cyl", 0.2, 0.2, 0.16, 12]} color={0xe9e4d8} position={[-0.1, 0.68, 0]} />
      <Part geo={["dome", 0.21]} color={0xcfd6dc} position={[-0.1, 0.76, 0]} />
      <Part geo={["cyl", 0.03, 0.03, 0.14, 6]} color={0xb7b2a8} position={[-0.1, 1.03, 0]} edges={false} />
      <group ref={cloud} position={[0.42, 1.18, 0.05]}>
        {CLOUD.map(([x, y, r]) => (
          <Part key={`${x}${y}`} geo={["sph", r, 10]} color={0xb9d3f2} position={[x, y, 0]} edges={false} />
        ))}
        <Part geo={["box", 0.5, 0.1, 0.18]} color={0xb9d3f2} position={[0, -0.1, 0]} edges={false} />
      </group>
      <Dashed a={[0.42, 1.0, 0.05]} b={[0.42, 0.62, 0.05]} color={0x7f9cc0} />
    </>
  );
};

/** SocWeB Lab: phone with a feed and three people; hearts, a bubble and a check float up. */
const FEED: [number, number][] = [[0.74, 0xf0c9b8], [0.5, 0xbcd3ea], [0.26, 0xcde3c3]];
const SOCIAL_FLOATERS: [Draw, number, number, number][] = [
  [DRAW.heart, -0.3, 0.1, 0.26],
  [DRAW.bubble, 0.1, -0.1, 0.32],
  [DRAW.heart, 0.3, 0.15, 0.22],
  [DRAW.check, 0.5, -0.25, 0.24],
];
const Social: FC<ModelProps> = (props) => (
  <>
    <group position={[-0.12, 0, 0]} rotation={[0, Math.PI / 4, 0]}>
      <Part geo={["box", 0.5, 0.92, 0.07]} color={0x2c2f36} position={[0, 0.5, 0]} />
      <Part geo={["box", 0.42, 0.8, 0.01]} color={0xf7f7f5} position={[0, 0.5, 0.04]} edges={false} />
      {FEED.map(([y, c]) => (
        <group key={y}>
          <Part geo={["box", 0.34, 0.18, 0.012]} color={c} position={[0, y, 0.048]} edges={false} />
          <Part geo={["sph", 0.035, 6]} color={0xe0566b} position={[0.12, y - 0.05, 0.058]} edges={false} />
        </group>
      ))}
    </group>
    <Person x={0.48} z={0.2} c={0xe08a5f} s={1.25} />
    <Person x={0.22} z={0.55} c={0x6d9fc4} s={1.05} />
    <Person x={0.5} z={-0.25} c={0x8fb36a} s={1.1} />
    <Floaters items={SOCIAL_FLOATERS} base={1.0} rise={0.7} speed={0.3} {...props} />
  </>
);

/** Code-switching study: "Hi" and "你好" speech bubbles that bob on hover. */
const HI = DRAW.text("Hi", "#6b2c12");
const NIHAO = DRAW.text("你好", "#163c63");
const Bubbles: FC<ModelProps> = ({ hovered }) => {
  const a = useRef<THREE.Group>(null);
  const b = useRef<THREE.Group>(null);
  useAnim(hovered, (now) => {
    const k = hovered ? 1 : 0;
    if (a.current) a.current.position.y = Math.sin(now * 2) * 0.04 * k;
    if (b.current) b.current.position.y = Math.cos(now * 2) * 0.04 * k;
  });
  return (
    <group rotation={[0, Math.PI / 4, 0]}>
      <group ref={a}>
        <Part geo={["sph", 0.34, 12]} color={0xe9a37f} position={[-0.25, 0.7, 0]} scale={[1.25, 0.85, 0.55]} />
        <Part geo={["cone", 0.09, 0.24, 4]} color={0xe9a37f} position={[-0.45, 0.4, 0]} rotation={[0, 0, 0.6]} edges={false} />
        <Sprite draw={HI} w={0.5} h={0.3} position={[-0.25, 0.7, 0.3]} onTop />
      </group>
      <group ref={b}>
        <Part geo={["sph", 0.32, 12]} color={0x92b6db} position={[0.3, 1.15, 0]} scale={[1.25, 0.85, 0.55]} />
        <Part geo={["cone", 0.08, 0.22, 4]} color={0x92b6db} position={[0.5, 0.86, 0]} rotation={[0, 0, -0.6]} edges={false} />
        <Sprite draw={NIHAO} w={0.56} h={0.3} position={[0.3, 1.15, 0.3]} onTop />
      </group>
    </group>
  );
};

/** Teens 4 Teens: small building with a blue roof, a flag and a person. No animation. */
const School: FC<ModelProps> = () => (
  <>
    <Part geo={["box", 1.0, 0.55, 0.7]} color={0xefe7d6} position={[0, 0.275, 0]} />
    <Part geo={["roof", 0.74, 0.45]} color={0x7c8fa8} position={[0, 0.775, 0]} />
    <Part geo={["box", 0.2, 0.3, 0.02]} color={0x8a5a3c} position={[0, 0.15, 0.36]} edges={false} />
    <Part geo={["cyl", 0.02, 0.02, 0.8, 6]} color={0x8a8a86} position={[0.65, 0.4, 0.3]} edges={false} />
    <Part geo={["box", 0.28, 0.16, 0.02]} color={0xd9603b} position={[0.8, 0.7, 0.3]} edges={false} />
    <Person x={-0.6} z={0.45} c={0xe08a5f} />
  </>
);

/** Helen Fellow: easel chalkboard with a bar chart and two students. No animation. */
const Chalkboard: FC<ModelProps> = () => (
  <>
    <Part geo={["box", 0.06, 1.1, 0.06]} color={0x9b7a55} position={[-0.4, 0.55, -0.1]} rotation={[0, 0, 0.08]} />
    <Part geo={["box", 0.06, 1.1, 0.06]} color={0x9b7a55} position={[0.4, 0.55, -0.1]} rotation={[0, 0, -0.08]} />
    <Part geo={["box", 1.0, 0.62, 0.06]} color={0x3e5b4b} position={[0, 0.78, 0]} />
    <Part geo={["box", 1.0, 0.04, 0.12]} color={0x9b7a55} position={[0, 0.45, 0.04]} />
    {[[-0.28, 0.18], [-0.13, 0.3], [0.02, 0.24], [0.17, 0.38]].map(([x, h]) => (
      <Part key={x} geo={["box", 0.1, h, 0.01]} color={0xf3d27a} position={[x, 0.56 + h / 2, 0.035]} edges={false} />
    ))}
    <Part geo={["box", 0.25, 0.02, 0.01]} color={0xffffff} position={[0.3, 0.96, 0.035]} edges={false} />
    <Person x={0.25} z={0.5} c={0x7f8fa6} s={0.9} />
    <Person x={-0.2} z={0.55} c={0xd4a86c} s={0.85} />
  </>
);

/** Placeholder for a model id that has no component yet. */
const Placeholder: FC<ModelProps> = () => (
  <Part geo={["box", 0.7, 0.7, 0.7]} color={0xd9d4c7} position={[0, 0.35, 0]} />
);

/** Keyed by experiences[].model.id in graph.json. */
const MODELS: Record<string, FC<ModelProps>> = {
  tesla: Tesla,
  amazon: Amazon,
  pgvec: PgVec,
  cpu: Cpu,
  school: School,
  civic: Civic,
  camera: Camera,
  social: Social,
  bubbles: Bubbles,
  chalkboard: Chalkboard,
};

export function Model({ id, ...props }: { id: string } & ModelProps) {
  const M = MODELS[id] ?? Placeholder;
  return <M {...props} />;
}
