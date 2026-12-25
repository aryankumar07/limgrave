import { projects } from "@/content/projects";
import type { Project } from "@/content/types";

export function getProjects(): Project[] {
  return projects;
}

export function getProject(slug: string): Project | undefined {
  return projects.find((p) => p.slug === slug);
}

/** The project after `slug`, wrapping from the last back to the first. */
export function getNextProject(slug: string): Project {
  const i = projects.findIndex((p) => p.slug === slug);
  return projects[(i + 1) % projects.length];
}

/** True for `/project/<known-slug>` or `/work/<known-slug>` (optional trailing slash). Used by proxy.ts to 404 early. */
export function isKnownProjectPath(pathname: string): boolean {
  const m = /^\/(?:project|work)\/([^/]+)\/?$/.exec(pathname);
  return !!m && projects.some((p) => p.slug === decodeURIComponent(m[1]));
}
