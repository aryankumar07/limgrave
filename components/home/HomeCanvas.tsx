"use client";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { HeroName } from "@/components/name/HeroName";
import type { Project } from "@/content/types";
import type { View } from "@/lib/canvas/layout";
import { canvasStore } from "@/lib/canvas/store";
import { Tile } from "./Tile";
import { useCanvasEngine } from "./useCanvasEngine";
import { ViewSwitch } from "./ViewSwitch";

type Props = { projects: Project[]; name: string; tagline: string };

export function HomeCanvas({ projects, name, tagline }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<View>("explore");
  const aspects = useMemo(() => projects.map((p) => p.cover.w / p.cover.h), [projects]);
  const engine = useCanvasEngine(root, aspects, setView);

  // The home page doesn't scroll. Restored on hide (Activity) so other pages scroll.
  useLayoutEffect(() => {
    const html = document.documentElement;
    html.classList.add("is-home");
    return () => html.classList.remove("is-home");
  }, []);

  return (
    <>
      <div className="home-name">
        <HeroName text={name} tagline={tagline} skipIntro={canvasStore.hasVisited} />
      </div>
      <div ref={root} className="home-canvas">
        {projects.map((p, i) => (
          <Tile key={p.slug} project={p} index={i} />
        ))}
      </div>
      <ViewSwitch view={view} onChange={(v) => engine.current?.setView(v)} />
    </>
  );
}
