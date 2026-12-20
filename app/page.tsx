import Link from "next/link";
import { PageTransition } from "@/components/motion/PageTransition";

export default function Home() {
  return (
    <PageTransition>
      <main className="p-8">
        <h1 className="t-display">Your Name</h1>
        <Link href="/information">information</Link>
      </main>
    </PageTransition>
  );
}
