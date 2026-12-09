import raw from "@/content/graph.json";

// Types for content/graph.json (copied from the mei-portfolio-map skill).
// All page content is read from that file; components never hard-code it.

export type TagId = "research" | "internship" | "build" | "community";
export type RegionId = "data" | "people" | "society";
export type SceneId = "peaks" | "farm" | "village";

export interface Tag {
  label: string;
  color: string;
}

export interface ModelSpec {
  id: string;
  shape: string;
  animation: string;
  why: string;
}

export interface RegionNode {
  experience: string;
  edgeLabel: string;
}

export interface RegionLink {
  from: string;
  to: string;
  label: string;
}

export interface Region {
  id: RegionId;
  name: string;
  terrain: string;
  scene: SceneId;
  color: string;
  blurb: string;
  worldPosition: [number, number];
  labelOffset: [number, number];
  nodes: RegionNode[];
  links: RegionLink[];
}

export interface SkillGroup {
  name: string;
  skills: string[];
}

export interface Experience {
  id: string;
  title: string;
  shortLabel: string;
  org: string;
  time: string;
  place: string;
  tags: TagId[];
  summary: string;
  bullets: string[];
  skills: string[];
  regions: { region: RegionId; edgeLabel: string }[];
  model: ModelSpec;
  why: string;
}

export interface Graph {
  meta: {
    name: string;
    version: string;
    updated: string;
    tagline: string;
    identity: string;
    /** `resume` is a path under public/, without the basePath. */
    links: { github: string; linkedin: string; email: string; resume: string };
    education: { school: string; degree: string; time: string; gpa: string };
  };
  person: { id: string; label: string; model: ModelSpec };
  tags: Record<TagId, Tag>;
  regions: Region[];
  skillGroups: SkillGroup[];
  experiences: Experience[];
  notIncludedYet: Record<string, string[]>;
  openQuestions: string[];
}

// JSON imports widen literals (string, number[]), so cast via unknown;
// validateGraph() checks the narrowed fields at build time.
export const graph = raw as unknown as Graph;

export const TAG_IDS = Object.keys(graph.tags) as TagId[];

const regionMap = new Map(graph.regions.map((r) => [r.id, r]));
const experienceMap = new Map(graph.experiences.map((e) => [e.id, e]));

export function isRegionId(id: string): id is RegionId {
  return regionMap.has(id as RegionId);
}

export function regionById(id: RegionId): Region {
  return regionMap.get(id)!;
}

export function experienceById(id: string): Experience {
  const e = experienceMap.get(id);
  if (!e) throw new Error(`graph.json: unknown experience "${id}"`);
  return e;
}

/** Throws at build time if graph.json is internally inconsistent. */
export function validateGraph(g: Graph): void {
  const problems: string[] = [];
  const allSkills = new Set(g.skillGroups.flatMap((s) => s.skills));
  const REGION_IDS = ["data", "people", "society"];
  const SCENE_IDS = ["peaks", "farm", "village"];
  const TAGS = ["research", "internship", "build", "community"];
  for (const t of Object.keys(g.tags)) if (!TAGS.includes(t)) problems.push(`unknown tag id ${t}`);
  for (const r of g.regions) {
    if (!REGION_IDS.includes(r.id)) problems.push(`unknown region id ${r.id}`);
    if (!SCENE_IDS.includes(r.scene)) problems.push(`region ${r.id}: unknown scene ${r.scene}`);
    if (r.worldPosition.length !== 2 || r.labelOffset.length !== 2)
      problems.push(`region ${r.id}: worldPosition and labelOffset must be [x, z]`);
    for (const n of r.nodes) {
      const e = experienceMap.get(n.experience);
      if (!e) problems.push(`region ${r.id}: unknown experience ${n.experience}`);
      else if (!e.regions.some((x) => x.region === r.id))
        problems.push(`region ${r.id} lists ${e.id}, but ${e.id}.regions does not list ${r.id}`);
    }
    for (const l of r.links) {
      for (const id of [l.from, l.to])
        if (!r.nodes.some((n) => n.experience === id))
          problems.push(`region ${r.id}: link endpoint ${id} is not a node of this region`);
    }
  }
  for (const e of g.experiences) {
    for (const t of e.tags) if (!(t in g.tags)) problems.push(`${e.id}: unknown tag ${t}`);
    for (const s of e.skills)
      if (!allSkills.has(s)) problems.push(`${e.id}: skill "${s}" is not in any skillGroup`);
    for (const x of e.regions) {
      const r = regionMap.get(x.region);
      if (!r) problems.push(`${e.id}: unknown region ${x.region}`);
      else if (!r.nodes.some((n) => n.experience === e.id))
        problems.push(`${e.id} lists region ${x.region}, but that region's nodes do not include it`);
    }
  }
  if (problems.length) throw new Error("graph.json is inconsistent:\n- " + problems.join("\n- "));
}
