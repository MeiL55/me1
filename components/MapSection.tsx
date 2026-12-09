"use client";

import dynamic from "next/dynamic";
import { Component, useState, type ReactNode } from "react";
import { COPY } from "@/lib/copy";
import { graph, regionById, TAG_IDS, type TagId } from "@/lib/graph";
import { useWebGL } from "@/lib/media";
import { go, useRoutedView } from "@/lib/route";

// three.js only runs in the browser, so the stage is left out of prerendering.
// The placeholder keeps the stage's height so the page doesn't jump when it loads.
const STAGE_HEIGHT = "h-[clamp(460px,52vw,620px)] max-[700px]:h-[520px]";
const Stage = dynamic(() => import("./scene/Stage"), {
  ssr: false,
  loading: () => <div className={STAGE_HEIGHT} />,
});

const NoWebGL = () => <p className="px-10 py-10 text-center text-muted">{COPY.noWebGL}</p>;

/** Catches a WebGL context that the probe allowed but three.js still couldn't create. */
class GLBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? <NoWebGL /> : this.props.children;
  }
}

export function MapSection() {
  const { view, fading } = useRoutedView();
  const region = view === "world" ? null : regionById(view);
  const webgl = useWebGL();
  const [activeTags, setActiveTags] = useState<Set<TagId>>(() => new Set(TAG_IDS));

  const toggleTag = (t: TagId) =>
    setActiveTags((prev) => {
      const next = new Set(prev);
      if (next.has(t)) {
        next.delete(t);
        if (next.size === 0) return new Set(TAG_IDS); // turning off the last tag turns all back on
      } else next.add(t);
      return next;
    });

  return (
    <section id="map" className="band" aria-label="Map">
      <div className="band-in">
        <nav className="flex min-h-11 items-center gap-3 text-[15px] text-muted" aria-label="Breadcrumb">
          {region && (
            <button
              type="button"
              onClick={() => go("world")}
              className="min-h-11 rounded-[10px] border border-line bg-card px-3.5 py-[9px] hover:border-ink focus-visible:border-ink"
            >
              {COPY.back}
            </button>
          )}
          <span>{region ? `${COPY.worldCrumb} / ${region.name}` : COPY.worldCrumb}</span>
        </nav>

        <h2 className="mt-1.5 text-[clamp(28px,3.6vw,40px)]">{region ? region.name : COPY.worldTitle}</h2>
        <p className="mt-2 max-w-[68ch] text-muted">{region ? region.blurb : COPY.worldBlurb}</p>

        {region && webgl !== false && (
          <div className="mt-4 flex flex-wrap items-center gap-2 text-sm text-muted">
            {COPY.tagFilterLabel}
            {TAG_IDS.map((t) => (
              <button
                key={t}
                type="button"
                aria-pressed={activeTags.has(t)}
                onClick={() => toggleTag(t)}
                className="inline-flex min-h-[38px] items-center gap-[7px] rounded-full border border-line bg-card px-[13px] py-[7px] text-sm aria-[pressed=false]:opacity-45"
              >
                <i className="size-[9px] rounded-full" style={{ background: graph.tags[t].color }} />
                {graph.tags[t].label}
              </button>
            ))}
          </div>
        )}

        <div
          className="relative isolate mt-[22px] transition-opacity duration-[180ms]"
          style={{ opacity: fading ? 0 : 1 }}
        >
          {webgl === null ? (
            <div className={STAGE_HEIGHT} />
          ) : webgl ? (
            <GLBoundary>
              <Stage view={view} activeTags={activeTags} />
            </GLBoundary>
          ) : (
            // Without WebGL the map is replaced by a note; the region cards below still work.
            <NoWebGL />
          )}
        </div>

        <div className="mt-3.5 flex flex-wrap justify-between gap-x-6 gap-y-2.5 text-sm text-muted">
          <div className="flex flex-wrap gap-2">
            <span className="rounded-[7px] bg-person px-2.5 py-[3px] text-[13px] font-semibold text-white">
              {COPY.legendPerson}
            </span>
            {graph.regions.map((r) => (
              <span
                key={r.id}
                className="rounded-[7px] px-2.5 py-[3px] text-[13px] font-semibold text-white"
                style={{ background: r.color }}
              >
                {COPY.legend[r.id]}
              </span>
            ))}
          </div>
          {webgl !== false && <span>{region ? COPY.hintRegion : COPY.hintWorld}</span>}
        </div>
      </div>
    </section>
  );
}
