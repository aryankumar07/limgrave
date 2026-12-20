import { ViewTransition, type ReactNode } from "react";

/*
 * Wrap each page's content (not the layout: enter/exit only fire when this
 * mounts/unmounts). Animations are defined in globals.css (.page-out/.page-in).
 */
export function PageTransition({ children }: { children: ReactNode }) {
  return (
    <ViewTransition enter="page-in" exit="page-out" default="none">
      {children}
    </ViewTransition>
  );
}
