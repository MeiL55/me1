import type { RegionId } from "./graph";

// Interface copy taken verbatim from the approved demo
// (.claude/skills/mei-portfolio-map/references/demo/index.html).
// It is not in graph.json because it describes the page, not Mei's experiences.

export const COPY = {
  worldTitle: "Three regions, one map",
  worldBlurb:
    "Peaks for the data systems I optimize, fields for the systems I build for people, a village for the people I study and teach. Click a region to walk in.",
  worldCrumb: "World map",
  back: "← World map",
  tagFilterLabel: "Show",
  hintWorld: "Drag to turn · hover a region · click to walk in",
  hintRegion: "Drag to turn · hover a place or a skill · click to open",
  noWebGL: "This map needs WebGL, which this browser has turned off. The regions are listed below.",
  legendPerson: "Person",
  legend: {
    data: "Data systems",
    people: "Systems for people",
    society: "People and society",
  } satisfies Record<RegionId, string>,
  places: (n: number) => `${n} places`,
  drawerSkills: "Skills",
  drawerRegions: "On the map in",
  youAreHere: "you are here",
  close: "Close",
};
