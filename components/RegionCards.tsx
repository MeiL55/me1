"use client";

import { COPY } from "@/lib/copy";
import { graph } from "@/lib/graph";
import { go, scrollToMap } from "@/lib/route";

/** Plain buttons below the map. They work without WebGL and on small screens. */
export function RegionCards() {
  return (
    <section className="band pt-0" aria-label="Regions">
      <div className="band-in grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-3.5">
        {graph.regions.map((r) => (
          <button
            key={r.id}
            type="button"
            onClick={() => {
              go(r.id);
              scrollToMap();
            }}
            className="block min-h-11 rounded-[14px] border-[1.5px] border-line bg-card px-[18px] py-4 text-left hover:border-ink focus-visible:border-ink"
          >
            <b className="flex items-center gap-[9px] font-display text-lg font-semibold">
              <i className="size-[11px] rounded-full" style={{ background: r.color }} />
              {r.name}
            </b>
            <p className="mt-1.5 text-[15px] text-muted">
              {r.terrain} · {COPY.places(r.nodes.length)}
            </p>
            <p className="mt-1.5 text-[15px] text-muted">{r.blurb}</p>
          </button>
        ))}
      </div>
    </section>
  );
}
