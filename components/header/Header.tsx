"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { site } from "@/content/site";
import { getProjects } from "@/lib/projects";
import { ContactLink } from "./ContactLink";
import { NavLink } from "./NavLink";
import { ThemeToggle } from "./ThemeToggle";

export function Header() {
  const home = usePathname() === "/";
  return (
    <header className="site-header" style={{ viewTransitionName: "site-header" }}>
      <div className="col-span-6 md:col-span-6">
        {home ? (
          <span className="t-header relative inline-block" data-roll>
            <span className="roll-label inline-block">
              Selected works <span className="tabular">[{getProjects().length}]</span>
            </span>
          </span>
        ) : (
          <Link href="/" className="u-link t-header inline-block" data-cursor="link" data-roll>
            <span className="roll-label inline-block">
              <span aria-hidden>←</span> Back
            </span>
          </Link>
        )}
      </div>
      <nav className="col-span-6 flex justify-end gap-5 md:col-span-6 md:grid md:grid-cols-6 md:gap-0">
        <span className="md:col-span-2">
          <NavLink href="/information">Information</NavLink>
        </span>
        <span className="md:col-span-2">
          <ContactLink email={site.email} />
        </span>
        <span className="md:col-span-2 md:text-right">
          <ThemeToggle />
        </span>
      </nav>
    </header>
  );
}
