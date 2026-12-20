import Link from "next/link";
import { PageTransition } from "@/components/motion/PageTransition";
import { SmoothScroll } from "@/components/motion/SmoothScroll";

// STUB (Task 3) — replaced in Task 10.
export default function Information() {
  return (
    <PageTransition>
      <SmoothScroll />
      <main className="p-8">
        <h1 className="t-h1">Information stub</h1>
        <Link href="/project/project-one">to project one</Link> · <Link href="/">home</Link>
        <div style={{ height: "300vh" }} />
      </main>
    </PageTransition>
  );
}
