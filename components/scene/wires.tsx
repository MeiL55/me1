"use client";

import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useStage } from "./stageContext";

const tmp = new THREE.Vector3();
const f = (n: number) => n.toFixed(1);

/**
 * Inside the canvas, after <LabelPlacer>: one dashed cubic curve per (skill, experience)
 * pair, from the bottom centre of the chip to the experience, redrawn every frame so the
 * wires follow drag rotation. Wires end at the top of the label for back-half experiences
 * (label above the model), otherwise at the top of the model.
 */
export function WirePlacer() {
  const { wires: W, labels } = useStage();
  useFrame(({ camera, gl }) => {
    const svg = W.svg;
    const root = W.root;
    if (!svg || !root) return;
    let out = "";
    // Hidden under 700px: skip the layout reads entirely.
    if (W.nodes.length && svg.getBoundingClientRect().width > 0) {
      const sr = root.getBoundingClientRect();
      const cr = gl.domElement.getBoundingClientRect();
      const chip = new Map<string, [number, number]>();
      for (const [s, el] of W.chips) {
        const b = el.getBoundingClientRect();
        chip.set(s, [b.left + b.width / 2 - sr.left, b.bottom - sr.top]);
      }
      const any = W.hoverNode || W.activeSkill;
      for (const n of W.nodes) {
        if (n.dim) continue;
        let nx: number;
        let ny: number;
        const lab = n.above ? labels.labels.get(`node:${n.id}`) : undefined;
        if (lab) {
          const lb = lab.el.getBoundingClientRect();
          nx = lb.left + lb.width / 2 - sr.left;
          ny = lb.top - sr.top;
        } else {
          const a = labels.anchors.get(`top:${n.id}`);
          if (!a) continue;
          a.getWorldPosition(tmp).project(camera);
          nx = ((tmp.x + 1) / 2) * cr.width + cr.left - sr.left;
          ny = ((1 - tmp.y) / 2) * cr.height + cr.top - sr.top;
        }
        for (const s of n.skills) {
          const p = chip.get(s);
          if (!p) continue;
          const on = W.hoverNode === n.id || W.activeSkill === s;
          const cls = on ? "on" : any ? "off" : "";
          out += `<path d="M${f(p[0])},${f(p[1])} C${f(p[0])},${f(p[1] + 70)} ${f(nx)},${f(ny - 110)} ${f(nx)},${f(ny)}" class="${cls}"/>`;
        }
      }
    }
    if (svg.innerHTML !== out) svg.innerHTML = out;
  });
  return null;
}
