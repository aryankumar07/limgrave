import Link from "next/link";
import { PageTransition } from "@/components/motion/PageTransition";
import { HeroName } from "@/components/name/HeroName";

export default function NotFound() {
  return (
    <PageTransition>
      <main className="grid min-h-svh place-items-center content-center gap-8 px-6 text-center">
        <HeroName text="404" tagline="This page drifted off the canvas." />
        <Link href="/" className="u-link t-header" data-cursor="link">
          Back to selected works
        </Link>
      </main>
    </PageTransition>
  );
}
