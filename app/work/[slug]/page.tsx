import type { Metadata } from "next";
import { Suspense } from "react";
import { PageTransition } from "@/components/motion/PageTransition";
import { SmoothScroll } from "@/components/motion/SmoothScroll";
import { WorkContent } from "@/components/work/WorkContent";
import { site } from "@/content/site";
import { getProject, getProjects } from "@/lib/projects";

export function generateStaticParams() {
  return getProjects().map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/work/[slug]">): Promise<Metadata> {
  const project = getProject((await params).slug);
  if (!project) return {};
  return { title: `${project.title} — ${site.name}`, description: project.teaser };
}

export default function WorkPage({ params }: PageProps<"/work/[slug]">) {
  return (
    <PageTransition>
      <SmoothScroll />
      <Suspense fallback={<main className="min-h-svh" />}>
        <WorkContent params={params} />
      </Suspense>
    </PageTransition>
  );
}
