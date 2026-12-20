import Link from "next/link";
import { PageTransition } from "@/components/motion/PageTransition";
import { HeroName } from "@/components/name/HeroName";
import { site } from "@/content/site";

export default function Home() {
  return (
    <PageTransition>
      <main className="grid min-h-svh place-items-center">
        <HeroName text={site.name} tagline={site.tagline} />
        <Link href="/information" data-cursor="view" className="fixed bottom-8 left-8">
          information (view cursor test)
        </Link>
      </main>
    </PageTransition>
  );
}
