import type { MetadataRoute } from "next";
import { site } from "@/content/site";
import { getProjects } from "@/lib/projects";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = ["/", "/information", ...getProjects().map((p) => `/work/${p.slug}`)];
  return paths.map((path) => ({ url: new URL(path, site.url).href }));
}
