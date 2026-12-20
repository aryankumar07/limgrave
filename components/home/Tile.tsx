import Image from "next/image";
import Link from "next/link";
import type { Project } from "@/content/types";

/** One project on the home canvas. The engine positions it; CSS sizes the media by aspect ratio. */
type Props = { project: Project; index: number; duplicate?: boolean };

export function Tile({ project, index, duplicate = false }: Props) {
  const { cover } = project;
  // The image is decorative here: the link is named by the title and tags below it.
  return (
    <Link
      href={`/project/${project.slug}`}
      className="tile"
      data-cursor="view"
      data-index={index}
      draggable={false}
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
        <span className="tile-title">{project.title}</span>
        <span className="t-label text-fg-2">{project.tags.join(", ")}</span>
      </span>
    </Link>
  );
}
