"use client";

import { graph } from "@/lib/graph";
import { useStage } from "./stageContext";

/**
 * Skill groups above the board, showing only skills used in this region.
 * Hover a chip to trace it; click to pin or unpin the highlight (for touch).
 */
export function SkillBoxes({
  used,
  lit,
  pinned,
  setHoverSkill,
  togglePin,
}: {
  used: Set<string>;
  /** Chips drawn solid: the active skill, or the hovered experience's skills. */
  lit: Set<string>;
  pinned: string | null;
  setHoverSkill: (s: string | null) => void;
  togglePin: (s: string) => void;
}) {
  const { wires } = useStage();
  return (
    <div className="relative z-[3] mb-10 grid grid-cols-[repeat(auto-fit,minmax(190px,1fr))] gap-3.5 max-[700px]:grid-cols-2 max-[700px]:gap-2.5 max-[600px]:mb-6">
      {graph.skillGroups.map((g) => {
        const skills = g.skills.filter((s) => used.has(s));
        if (!skills.length) return null;
        return (
          <div key={g.name} className="flex flex-col">
            <h3 className="mb-2 text-center font-sans text-sm font-medium leading-[1.2] text-muted">{g.name}</h3>
            <div className="flex flex-1 flex-wrap content-center items-center justify-center gap-1.5 rounded-[14px] border-[1.5px] border-ink bg-card p-2.5">
              {skills.map((s) => (
                <button
                  key={s}
                  ref={(el) => wires.setChip(s, el)}
                  type="button"
                  aria-pressed={pinned === s}
                  onPointerEnter={(e) => e.pointerType === "mouse" && setHoverSkill(s)}
                  onPointerLeave={(e) => e.pointerType === "mouse" && setHoverSkill(null)}
                  onClick={() => togglePin(s)}
                  className={`rounded-lg border px-2.5 py-[5px] text-[13px] transition-colors duration-150 max-[700px]:px-[7px] max-[700px]:py-[3px] max-[700px]:text-[12.5px] ${
                    lit.has(s) ? "border-ink bg-ink text-paper" : "border-line bg-paper"
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
