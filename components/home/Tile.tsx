import Image from "next/image";
import Link from "next/link";
import posthog from "posthog-js";
import type { Project } from "@/content/types";
import { RoughText } from "./RoughText";

/** One project on the home canvas. The engine positions it; CSS sizes the media by aspect ratio. */
type Props = { project: Project; index: number; duplicate?: boolean };

export function Tile({ project, index, duplicate = false }: Props) {
  const { cover } = project;
  const tags = project.tags.join(", ");
  // The image is decorative and the caption is split into letters: the label names the link.
  return (
    <Link
      href={`/work/${project.slug}`}
      aria-label={`${project.title} ${tags}`}
      className="tile"
      data-cursor="view"
      data-index={index}
      draggable={false}
      onClick={(e) =>
        posthog.capture("project_opened", {
          project_slug: project.slug,
          source: "home_canvas",
          view: e.currentTarget.closest<HTMLElement>(".home-canvas")?.dataset.view,
        })
      }
      aria-hidden={duplicate || undefined}
      tabIndex={duplicate ? -1 : undefined}
    >
      <span className="tile-media" style={{ aspectRatio: `${cover.w} / ${cover.h}` }}>
        <span className="tile-inner">
          <Image
            src={cover.src}
            alt=""
            fill
            sizes="(max-width: 768px) 78vw, 360px"
            draggable={false}
            preload={index < 4}
          />
        </span>
      </span>
      <span className="tile-caption">
        <RoughText text={project.title} className="tile-title" />
        <RoughText text={tags} className="t-label text-fg-2" />
      </span>
    </Link>
  );
}
