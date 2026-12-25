import { notFound } from "next/navigation";
import type { CSSProperties } from "react";
import { InlineScript } from "@/components/InlineScript";
import { ProjectTheme } from "@/components/project/ProjectTheme";
import { getNextProject, getProject } from "@/lib/projects";
import { themeScript } from "@/lib/projectTheme";
import { splitLines } from "@/lib/work/lines";
import { MAX_WIDTH_SVH, SECTION_SVH } from "@/lib/work/slots";
import { NextFooter } from "./NextFooter";
import { ScrollHint } from "./ScrollHint";
import { SideImages } from "./SideImages";
import { SlabLines, SlabText } from "./SlabText";
import { Tiles } from "./Tiles";

/** Everything that depends on the URL. Rendered inside <Suspense> so the route shell stays shared. */
export async function WorkContent({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const project = getProject(slug);
  if (!project) notFound();
  const next = getNextProject(slug);
  const { bg, fg, accent } = project.workTheme;
  const style = {
    "--accent": accent,
    "--travel": `${SECTION_SVH}svh`,
    "--max-w": `${MAX_WIDTH_SVH}svh`,
  } as CSSProperties;

  return (
    <main style={style}>
      <InlineScript html={themeScript(bg, fg)} />
      <ProjectTheme bg={bg} fg={fg} />
      <section className="work-intro">
        <SideImages key={`images-${slug}`} images={project.sides} />
        <div className="work-stage">
          <SlabText key={`text-${slug}`} id={slug} className="work-text">
            <div className="work-heading">
              <h1 className="work-title">
                <SlabLines lines={[project.title]} />
              </h1>
              {project.link && (
                <a
                  href={project.link}
                  target="_blank"
                  rel="noreferrer"
                  className="work-link"
                  aria-label={`Visit ${project.title}`}
                  data-cursor="link"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden>
                    <path d="M2 22L21 3M5 3H21V19" />
                  </svg>
                </a>
              )}
            </div>
            <p className="t-lede">
              <SlabLines lines={splitLines(project.teaser)} />
            </p>
          </SlabText>
          <ScrollHint key={`hint-${slug}`} />
        </div>
      </section>
      {/* The footer's colour, which shows at the sides once the tiles shrink. */}
      <div className="work-next" style={{ background: next.workTheme.bg }}>
        <Tiles key={`tiles-${slug}`} project={project} />
        <NextFooter key={`next-${slug}`} project={next} />
      </div>
    </main>
  );
}
