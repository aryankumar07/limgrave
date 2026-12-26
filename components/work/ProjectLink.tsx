"use client";
import posthog from "posthog-js";
import type { ReactNode } from "react";

type Props = { slug: string; title: string; href: string; children: ReactNode };

/** A project's outbound link, in the title of /work/<slug>. */
export function ProjectLink({ slug, title, href, children }: Props) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="work-link"
      aria-label={`Visit ${title}`}
      data-cursor="link"
      onClick={() => posthog.capture("project_link_clicked", { project_slug: slug })}
    >
      {children}
    </a>
  );
}
