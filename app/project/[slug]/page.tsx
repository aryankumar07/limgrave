import Link from "next/link";
import { PageTransition } from "@/components/motion/PageTransition";
import { SmoothScroll } from "@/components/motion/SmoothScroll";
import { getProjects } from "@/lib/projects";

// STUB (Task 3) — replaced in Task 9.
export function generateStaticParams() {
  return getProjects().map((p) => ({ slug: p.slug }));
}

export default async function ProjectPage({ params }: PageProps<"/project/[slug]">) {
  const { slug } = await params;
  return (
    <PageTransition>
      <SmoothScroll />
      <main className="p-8">
        <h1 className="t-h1">Project stub: {slug}</h1>
        <Link href="/information">to information</Link> · <Link href="/">home</Link>
        <div style={{ height: "300vh" }} />
      </main>
    </PageTransition>
  );
}
