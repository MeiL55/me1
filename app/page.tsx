import { Header } from "@/components/Header";
import { MapSection } from "@/components/MapSection";
import { RegionCards } from "@/components/RegionCards";
import { graph, validateGraph } from "@/lib/graph";

// Runs at build time (static export): a broken graph.json fails the build.
validateGraph(graph);

export default function Page() {
  return (
    <>
      <Header />
      <main>
        <MapSection />
        <RegionCards />
      </main>
    </>
  );
}
