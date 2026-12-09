import { graph } from "@/lib/graph";

export function Header() {
  const { name, tagline, links } = graph.meta;
  return (
    <header className="band pb-0">
      <div className="band-in flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
        <div>
          <h1 className="text-[clamp(34px,5vw,52px)]">{name}</h1>
          <p className="mt-2.5 max-w-[60ch] text-[17px] text-muted">{tagline}</p>
        </div>
        <p className="flex flex-wrap gap-x-[18px] gap-y-1.5 text-[15px]">
          <a href={links.github} className="underline">GitHub</a>
          <a href={links.linkedin} className="underline">LinkedIn</a>
          <a
            href={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}${links.resume}`}
            target="_blank"
            rel="noopener"
            className="underline"
          >
            Resume (PDF)
          </a>
          <span className="text-muted">{links.email}</span>
        </p>
      </div>
    </header>
  );
}
