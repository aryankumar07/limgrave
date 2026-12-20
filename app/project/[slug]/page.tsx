import type { Metadata } from "next";
import { Suspense } from "react";
import { PageTransition } from "@/components/motion/PageTransition";
import { SmoothScroll } from "@/components/motion/SmoothScroll";
import { ProjectContent } from "@/components/project/ProjectContent";
import { ScrollPercent } from "@/components/project/ScrollPercent";
import { site } from "@/content/site";
import { getProject, getProjects } from "@/lib/projects";

export function generateStaticParams() {
  return getProjects().map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/project/[slug]">): Promise<Metadata> {
  const project = getProject((await params).slug);
  if (!project) return {};
  return { title: `${project.title} — ${site.name}`, description: project.teaser };
}

export default function ProjectPage({ params }: PageProps<"/project/[slug]">) {
  return (
    <PageTransition>
      <SmoothScroll />
      <ScrollPercent />
      <Suspense fallback={<main className="project min-h-svh" />}>
        <ProjectContent params={params} />
      </Suspense>
    </PageTransition>
  );
}
