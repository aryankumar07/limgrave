import Image from "next/image";
import { notFound } from "next/navigation";
import { InlineScript } from "@/components/InlineScript";
import { getNextProject, getProject } from "@/lib/projects";
import { themeScript } from "@/lib/projectTheme";
import { Blocks } from "./Blocks";
import { Meta } from "./Meta";
import { NextProject } from "./NextProject";
import { ProjectTheme } from "./ProjectTheme";
import { Reveal } from "./Reveal";
import { SplitTitle } from "./SplitTitle";

/** Everything that depends on the URL. Rendered inside <Suspense> so the route shell stays shared. */
export async function ProjectContent({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const project = getProject(slug);
  if (!project) notFound();
  const next = getNextProject(slug);
  const { bg, fg } = project.theme;

  return (
    <main className="project">
      <InlineScript html={themeScript(bg, fg)} />
      <ProjectTheme bg={bg} fg={fg} />
      <header className="project-intro">
        <SplitTitle text={project.title} className="t-h1 project-title" />
        <Reveal kind="text" className="project-meta">
          <Meta project={project} />
        </Reveal>
      </header>

      <Reveal kind="image" className="project-hero pic">
        <Image src={project.hero.src} alt={project.hero.alt} width={project.hero.w} height={project.hero.h} sizes="100vw" priority />
      </Reveal>

      <Reveal kind="text" className="project-lede">
        <p className="t-lede">{project.summary}</p>
        <p className="body-lg mt-6 text-fg-2">{project.teaser}</p>
        {project.awards?.length ? (
          <ul className="awards">
            {project.awards.map((a) => (
              <li key={a} className="t-label">
                {a}
              </li>
            ))}
          </ul>
        ) : null}
      </Reveal>

      <Blocks blocks={project.blocks} />
      <NextProject project={next} />
    </main>
  );
}
