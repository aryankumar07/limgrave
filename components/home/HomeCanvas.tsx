"use client";
import posthog from "posthog-js";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { nextFx } from "@/components/name/effects";
import { HeroName } from "@/components/name/HeroName";
import type { Project } from "@/content/types";
import type { View } from "@/lib/canvas/layout";
import { canvasStore } from "@/lib/canvas/store";
import { tileSources } from "@/lib/canvas/tiles";
import { isFinePointerDesktop, prefersReducedMotion } from "@/lib/media";
import { TaglineButton } from "./TaglineButton";
import { Tile } from "./Tile";
import { useCanvasEngine } from "./useCanvasEngine";
import { ViewSwitch } from "./ViewSwitch";

type Props = { projects: Project[]; name: string; tagline: string };

export function HomeCanvas({ projects, name, tagline }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const nameRef = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<View>("explore");
  // Few projects are repeated so the explore field is always full (copies are hidden from AT).
  const sources = useMemo(() => tileSources(projects.length), [projects.length]);
  const aspects = useMemo(() => sources.map((i) => projects[i].cover.w / projects[i].cover.h), [sources, projects]);
  const engine = useCanvasEngine(root, nameRef, aspects, setView);

  // The home page doesn't scroll. Restored on hide (Activity) so other pages scroll.
  useLayoutEffect(() => {
    const html = document.documentElement;
    html.classList.add("is-home");
    return () => html.classList.remove("is-home");
  }, []);

  // Cmd/Ctrl + L: next hover effect for the name. Takes over the browser's address-bar shortcut, so
  // only where the effects run.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.shiftKey || e.altKey || e.key.toLowerCase() !== "l") return;
      if (!isFinePointerDesktop() || prefersReducedMotion()) return;
      e.preventDefault();
      if (!e.repeat) {
        nextFx();
        posthog.capture("name_effect_changed");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <>
      <div ref={nameRef} className="home-name">
        <HeroName text={name} tagline={<TaglineButton text={tagline} />} skipIntro={canvasStore.hasVisited} />
      </div>
      <div ref={root} className="home-canvas">
        {sources.map((p, i) => (
          <Tile key={`${projects[p].slug}-${i}`} project={projects[p]} index={i} duplicate={i >= projects.length} />
        ))}
      </div>
      <ViewSwitch view={view} onChange={(v) => engine.current?.setView(v)} />
    </>
  );
}
