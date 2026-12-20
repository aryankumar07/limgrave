import { HomeCanvas } from "@/components/home/HomeCanvas";
import { PageTransition } from "@/components/motion/PageTransition";
import { site } from "@/content/site";
import { getProjects } from "@/lib/projects";

export default function Home() {
  return (
    <PageTransition>
      <main className="home">
        <HomeCanvas projects={getProjects()} name={site.name} tagline={site.tagline} />
      </main>
    </PageTransition>
  );
}
