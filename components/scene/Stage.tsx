"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type * as THREE from "three";
import { Drawer } from "@/components/Drawer";
import { experienceById, regionById, type RegionId, type TagId } from "@/lib/graph";
import { layoutRegion } from "@/lib/layout";
import { useReducedMotion } from "@/lib/media";
import { takePendingOpen, type View } from "@/lib/route";
import { LabelLayer, LabelPlacer } from "./labels";
import { SkillBoxes } from "./SkillBoxes";
import { LabelRegistry, MotionContext, StageContext, WireRegistry, type StageApi } from "./stageContext";
import { WirePlacer } from "./wires";
import { RegionLabels, RegionScene } from "./RegionScene";
import { WorldLabels, WorldScene } from "./WorldScene";

// three r155+ dropped "legacy" light units; multiplying by π restores the r128 demo's brightness.
const LIGHT_UNITS = Math.PI;
const DRAG_THRESHOLD_PX = 4;
const DRAG_RAD_PER_PX = 0.006;

type Rotation = { target: number; current: number };

/** Orthographic camera framed like the demo's resize(): the board fills the canvas width. */
function CameraRig({ view }: { view: View }) {
  const camera = useThree((s) => s.camera) as THREE.OrthographicCamera;
  const { width, height } = useThree((s) => s.size);
  useLayoutEffect(() => {
    if (!width || !height) return;
    const asp = width / height;
    const world = view === "world";
    const narrow = width < 700;
    const half = narrow
      ? Math.max((world ? 8.6 : 7.4) / asp, world ? 5.2 : 5.4)
      : Math.max((world ? 10.2 : 10.4) / asp, world ? 6.4 : 6.0);
    camera.position.set(20, 17.6, 20);
    camera.lookAt(0, 0.6, 0);
    camera.left = -half * asp;
    camera.right = half * asp;
    camera.top = half;
    camera.bottom = -half;
    camera.zoom = 1;
    camera.updateProjectionMatrix();
  }, [camera, width, height, view]);
  return null;
}

/** Holds the current view and eases its rotation toward the drag target. */
function Turntable({ rot, children }: { rot: React.RefObject<Rotation>; children: React.ReactNode }) {
  const group = useRef<THREE.Group>(null);
  useFrame(() => {
    const r = rot.current;
    r.current += (r.target - r.current) * 0.12;
    if (group.current) group.current.rotation.y = r.current;
  });
  return <group ref={group}>{children}</group>;
}

export default function Stage({ view, activeTags }: { view: View; activeTags: Set<TagId> }) {
  const wrap = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const rot = useRef<Rotation>({ target: 0, current: 0 });
  const drag = useRef<{ x: number; r: number; moved: boolean } | null>(null);
  const lastGestureWasDrag = useRef(false);
  const reducedMotion = useReducedMotion();
  const pointerOver = useRef(false);
  const [hoverRegion, setHoverRegion] = useState<RegionId | null>(null);
  // Moving from a terrain to its label (or back) crosses a small gap; a short
  // grace period before un-hovering keeps the label from flickering shut.
  const hoverTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const setHover = useCallback((id: RegionId | null) => {
    clearTimeout(hoverTimer.current);
    if (id) setHoverRegion(id);
    else hoverTimer.current = setTimeout(() => setHoverRegion(null), 100);
  }, []);
  useEffect(() => () => clearTimeout(hoverTimer.current), []);

  const [hoverNode, setHoverNode] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const closeDrawer = useCallback(() => setOpenId(null), []);

  // Stage width decides the narrow (<700px) layout, as in the demo (wrap.clientWidth).
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const el = wrap.current!;
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    setWidth(el.clientWidth);
    return () => ro.disconnect();
  }, []);
  const narrow = width > 0 && width < 700;
  const region = view === "world" ? null : regionById(view);
  const placements = useMemo(() => (region ? layoutRegion(region, narrow) : []), [region, narrow]);

  // Skills: hovering a chip traces it; clicking pins it (touch has no hover).
  const [hoverSkill, setHoverSkill] = useState<string | null>(null);
  const [pinnedSkill, setPinnedSkill] = useState<string | null>(null);
  const activeSkill = hoverSkill ?? pinnedSkill;
  const togglePin = useCallback((s: string) => setPinnedSkill((p) => (p === s ? null : s)), []);

  const exps = useMemo(() => placements.map((p) => experienceById(p.id)), [placements]);
  const usedSkills = useMemo(() => new Set(exps.flatMap((e) => e.skills)), [exps]);
  // Tag filter: experiences with none of the active tags are dimmed and lose their wires.
  const dimmed = useMemo(
    () => new Set(exps.filter((e) => !e.tags.some((t) => activeTags.has(t))).map((e) => e.id)),
    [exps, activeTags],
  );
  const highlighted = useMemo(
    () =>
      new Set(
        exps
          .filter((e) => e.id === hoverNode || (activeSkill !== null && e.skills.includes(activeSkill)))
          .map((e) => e.id),
      ),
    [exps, hoverNode, activeSkill],
  );
  const litSkills = useMemo(() => {
    const lit = new Set(hoverNode ? experienceById(hoverNode).skills : []);
    if (activeSkill) lit.add(activeSkill);
    return lit;
  }, [hoverNode, activeSkill]);

  // Hand the per-render state to the per-frame wire drawer.
  useLayoutEffect(() => {
    const W = api.wires;
    W.svg = svg.current;
    W.root = root.current;
    W.hoverNode = hoverNode;
    W.activeSkill = activeSkill;
    W.nodes = placements.map((p) => ({
      id: p.id,
      skills: experienceById(p.id).skills,
      dim: dimmed.has(p.id),
      above: p.back,
    }));
  });

  const setCursor = () => {
    if (wrap.current)
      wrap.current.style.cursor = drag.current?.moved ? "grabbing" : pointerOver.current ? "pointer" : "grab";
  };

  const api = useMemo<StageApi>(
    () => ({
      labels: new LabelRegistry(),
      wires: new WireRegistry(),
      wasDrag: () => lastGestureWasDrag.current,
      setPointer: (on) => {
        pointerOver.current = on;
        setCursor();
      },
    }),
    [],
  );

  // Each view starts unrotated (demo: clear() resets rotY).
  useEffect(() => {
    rot.current.target = rot.current.current = 0;
    pointerOver.current = false;
    clearTimeout(hoverTimer.current);
    setHoverRegion(null);
    setHoverNode(null);
    setHoverSkill(null);
    setPinnedSkill(null);
    // A jump from another region's drawer reopens the same experience here.
    setOpenId(takePendingOpen());
    setCursor();
  }, [view]);

  // Drag anywhere on the stage turns the board. Listening on window keeps the
  // drag alive when the pointer leaves the canvas, without capturing events away from R3F.
  const onPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    drag.current = { x: e.clientX, r: rot.current.target, moved: false };
    lastGestureWasDrag.current = false;
    const move = (ev: PointerEvent) => {
      const d = drag.current;
      if (!d) return;
      const dx = ev.clientX - d.x;
      if (Math.abs(dx) > DRAG_THRESHOLD_PX) d.moved = true;
      if (d.moved) rot.current.target = d.r + dx * DRAG_RAD_PER_PX;
      setCursor();
    };
    const up = () => {
      lastGestureWasDrag.current = !!drag.current?.moved;
      drag.current = null;
      setCursor();
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  };

  const regionProps = region && {
    region,
    placements,
    highlighted,
    dimmed,
    hoverNode,
    setHover: setHoverNode,
    onOpen: setOpenId,
  };

  return (
    <StageContext.Provider value={api}>
      <MotionContext.Provider value={reducedMotion}>
        <div ref={root} className="relative">
          {region && (
            <SkillBoxes
              used={usedSkills}
              lit={litSkills}
              pinned={pinnedSkill}
              setHoverSkill={setHoverSkill}
              togglePin={togglePin}
            />
          )}
          <svg
            ref={svg}
            aria-hidden="true"
            className="wires pointer-events-none absolute inset-0 z-[1] size-full overflow-visible max-[700px]:hidden"
          />
          {/* The drawer overlays the map from the right; under 600px it flows below it. */}
          <div className="relative">
            <div
              ref={wrap}
              onPointerDown={onPointerDown}
              className="relative h-[clamp(460px,52vw,620px)] cursor-grab touch-pan-y select-none max-[700px]:h-[520px]"
            >
              <Canvas
                orthographic
                camera={{ manual: true, near: 0.1, far: 200, position: [20, 17.6, 20] }}
                dpr={[1, 2]}
                gl={{ antialias: true, alpha: true }}
                legacy
                linear
                flat
                aria-label="Interactive 3D map"
                onCreated={(state) => {
                  // Dev only: lets browser tests inspect the scene.
                  if (process.env.NODE_ENV !== "production") Object.assign(window, { __r3f: state });
                }}
              >
                <CameraRig view={view} />
                <hemisphereLight args={[0xffffff, 0x9d988b, 0.72 * LIGHT_UNITS]} />
                <directionalLight position={[6, 14, 3]} intensity={0.55 * LIGHT_UNITS} />
                <Turntable rot={rot}>
                  {regionProps ? (
                    <RegionScene key={regionProps.region.id} {...regionProps} />
                  ) : (
                    <WorldScene hover={hoverRegion} setHover={setHover} />
                  )}
                </Turntable>
                <LabelPlacer />
                <WirePlacer />
              </Canvas>
              <LabelLayer>
                {regionProps ? (
                  <RegionLabels key={regionProps.region.id} {...regionProps} />
                ) : (
                  <WorldLabels hover={hoverRegion} setHover={setHover} />
                )}
              </LabelLayer>
            </div>
            {region && openId && <Drawer id={openId} view={view} onClose={closeDrawer} />}
          </div>
        </div>
      </MotionContext.Provider>
    </StageContext.Provider>
  );
}
