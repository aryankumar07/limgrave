import type { Metadata } from "next";
import { FlowPage } from "@/components/info/FlowPage";
import { GooglyFace } from "@/components/info/GooglyFace";
import { LinkPreviews } from "@/components/info/LinkPreviews";
import { SocialLinks } from "@/components/info/SocialLinks";
import { PageTransition } from "@/components/motion/PageTransition";
import { SmoothScroll } from "@/components/motion/SmoothScroll";
import { site } from "@/content/site";
import { getProjects } from "@/lib/projects";

export const metadata: Metadata = {
  title: `Information — ${site.name}`,
  description: `${site.name}, ${site.role}, ${site.location}.`,
};

/** Covers of the projects the description links to. */
const linked = new Set(site.bio.flat().map((item) => (typeof item === "string" ? undefined : item.href)));
const previews = getProjects()
  .map((p) => ({ href: `/work/${p.slug}`, cover: p.cover }))
  .filter((p) => linked.has(p.href));

export default function Information() {
  return (
    <PageTransition>
      <SmoothScroll />
      <div className="info-page">
        <FlowPage paragraphs={site.bio} photo={site.cutout} />
        <SocialLinks links={site.socials} />
        <GooglyFace />
        <LinkPreviews previews={previews} />
      </div>
    </PageTransition>
  );
}
