"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

export function NavLink({ href, children }: { href: string; children: ReactNode }) {
  const current = usePathname() === href;
  return (
    <Link
      href={href}
      aria-current={current ? "page" : undefined}
      className="u-link t-header inline-block"
      data-cursor="link"
      data-roll
      tabIndex={current ? -1 : undefined}
    >
      <span className="roll-label inline-block">{children}</span>
    </Link>
  );
}
