import Image from "next/image";
import Link from "next/link";
import type { Project } from "@/content/types";

export function NextProject({ project }: { project: Project }) {
  return (
    <section className="next-project">
      <p className="t-header text-fg-2">Click to discover next project</p>
      <Link href={`/project/${project.slug}`} className="next-link" data-cursor="view">
        <span className="next-media">
          <Image src={project.cover.src} alt="" width={project.cover.w} height={project.cover.h} sizes="(max-width: 768px) 80vw, 40vw" />
        </span>
        <span className="t-h1 next-title">{project.title}</span>
      </Link>
    </section>
  );
}
