import { HomeCanvas } from "@/components/home/HomeCanvas";
import { PageTransition } from "@/components/motion/PageTransition";
import { site } from "@/content/site";
import { getProjects } from "@/lib/projects";

/** Tells search engines whose site this is and which social profiles are the same person. */
const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "WebSite", name: site.name, url: site.url },
    {
      "@type": "Person",
      name: site.name,
      url: site.url,
      jobTitle: site.role,
      address: { "@type": "PostalAddress", addressLocality: site.location },
      sameAs: site.socials.map((s) => s.href),
    },
  ],
};

export default function Home() {
  return (
    <PageTransition>
      <main className="home">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
        <HomeCanvas projects={getProjects()} name={site.name} tagline={site.tagline} />
      </main>
    </PageTransition>
  );
}
