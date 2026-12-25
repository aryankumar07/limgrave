import type { Metadata } from "next";
import { FlowPage } from "@/components/info/FlowPage";
import { GooglyFace } from "@/components/info/GooglyFace";
import { SocialLinks } from "@/components/info/SocialLinks";
import { PageTransition } from "@/components/motion/PageTransition";
import { SmoothScroll } from "@/components/motion/SmoothScroll";
import { site } from "@/content/site";

export const metadata: Metadata = {
  title: `Information — ${site.name}`,
  description: `${site.name}, ${site.role}, ${site.location}.`,
};

export default function Information() {
  return (
    <PageTransition>
      <SmoothScroll />
      <div className="info-page">
        <FlowPage paragraphs={[...site.bio, [site.practice.statement]]} photo={site.cutout} />
        <SocialLinks links={site.socials} />
        <GooglyFace />
      </div>
    </PageTransition>
  );
}
