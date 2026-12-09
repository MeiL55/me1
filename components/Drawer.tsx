"use client";

import { useEffect, useRef } from "react";
import { COPY } from "@/lib/copy";
import { experienceById, graph } from "@/lib/graph";
import { go, type View } from "@/lib/route";

/** Detail drawer for one experience: everything from graph.json, plus the regions it sits in. */
export function Drawer({ id, view, onClose }: { id: string; view: View; onClose: () => void }) {
  const e = experienceById(id);
  const inRegions = graph.regions.filter((r) => r.nodes.some((n) => n.experience === id));
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    ref.current?.scrollTo({ top: 0 });
    // Under 600px the drawer flows below the map; bring it into view.
    if (window.innerWidth <= 600) ref.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [id]);

  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => ev.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <aside
      ref={ref}
      aria-label={e.title}
      className="absolute top-0 right-0 z-[4] max-h-full w-[min(380px,100%)] overflow-auto rounded-2xl border-[1.5px] border-ink bg-card px-[22px] py-5 max-[600px]:relative max-[600px]:mt-3 max-[600px]:max-h-none"
    >
      <button
        type="button"
        aria-label={COPY.close}
        onClick={onClose}
        className="absolute top-2.5 right-2.5 size-10 rounded-[10px] text-2xl leading-none hover:bg-paper"
      >
        ×
      </button>
      <p className="flex gap-1.5">
        {e.tags.map((t) => (
          <span
            key={t}
            className="inline-block rounded-full px-[7px] py-px text-[11.5px] font-semibold text-white"
            style={{ background: graph.tags[t].color }}
          >
            {graph.tags[t].label}
          </span>
        ))}
      </p>
      <h3 className="mt-2 mb-0.5 pr-8 text-2xl">{e.title}</h3>
      <p className="font-medium">{e.org}</p>
      <p className="mt-0.5 mb-3 text-sm text-muted">
        {e.time} · {e.place}
      </p>
      <p>{e.summary}</p>
      <ul className="my-2.5 list-disc pl-[18px]">
        {e.bullets.map((b) => (
          <li key={b} className="my-1.5">
            {b}
          </li>
        ))}
      </ul>

      <h4 className="mt-4 mb-2 text-sm font-medium text-muted">{COPY.drawerSkills}</h4>
      <p className="flex flex-wrap gap-1.5">
        {e.skills.map((s) => (
          <span key={s} className="rounded-lg border border-line bg-paper px-2.5 py-[5px] text-[13px]">
            {s}
          </span>
        ))}
      </p>

      <h4 className="mt-4 mb-2 text-sm font-medium text-muted">{COPY.drawerRegions}</h4>
      <p className="flex flex-col gap-1.5">
        {inRegions.map((r) => {
          const here = r.id === view;
          return (
            <button
              key={r.id}
              type="button"
              aria-current={here ? "location" : undefined}
              onClick={() => !here && go(r.id, id)}
              className={`flex min-h-11 items-center gap-[9px] rounded-[10px] border bg-paper px-3 py-[9px] text-left ${
                here ? "cursor-default border-ink" : "border-line hover:border-ink"
              }`}
            >
              <i className="size-2.5 flex-none rounded-full" style={{ background: r.color }} />
              {r.name}
              {here && ` · ${COPY.youAreHere}`}
            </button>
          );
        })}
      </p>
    </aside>
  );
}
