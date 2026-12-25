import type { Project } from "@/content/types";
import { splitLines } from "@/lib/work/lines";
import { GrowImage } from "./GrowImage";
import { SlabLines, SlabText } from "./SlabText";

/** Section two: one tile per description, half image and half pinned text, swapping sides. */
export function Tiles({ project }: { project: Project }) {
  return (
    <section className="work-tiles">
      {project.details.map((d, i) => (
        <article key={d.title} className="work-tile" data-image={i % 2 ? "right" : "left"}>
          <GrowImage img={d.image} />
          <SlabText id={`${project.slug}-${i}`} onScroll className="work-tile-text">
            <p className="t-label tabular">
              <SlabLines lines={[`${i + 1}`.padStart(2, "0")]} />
            </p>
            <h2 className="work-tile-title">
              <SlabLines lines={[d.title]} />
            </h2>
            <p className="work-tile-body">
              <SlabLines lines={splitLines(d.body)} />
            </p>
          </SlabText>
        </article>
      ))}
    </section>
  );
}
