import type { Metadata } from "next";
import { FlowPage } from "@/components/info/FlowPage";
import { PageTransition } from "@/components/motion/PageTransition";
import { site } from "@/content/site";

export const metadata: Metadata = {
  title: `Information — ${site.name}`,
  description: `${site.name}, ${site.role}, ${site.location}.`,
};

export default function Information() {
  return (
    <PageTransition>
      <FlowPage paragraphs={[...site.bio, [site.practice.statement]]} photo={site.cutout} />
    </PageTransition>
  );
}
