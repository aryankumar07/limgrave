"use client";
import type { View } from "@/lib/canvas/layout";

const VIEWS: View[] = ["explore", "grid", "list"];

export function ViewSwitch({ view, onChange }: { view: View; onChange: (v: View) => void }) {
  return (
    <div className="view-switch" style={{ viewTransitionName: "view-switch" }} role="group" aria-label="Layout">
      {VIEWS.map((v) => (
        <button
          key={v}
          type="button"
          aria-pressed={view === v}
          onClick={() => onChange(v)}
          className="u-link t-label cursor-pointer"
          data-cursor="link"
          data-roll
        >
          <span className="roll-label inline-block">{v}</span>
        </button>
      ))}
    </div>
  );
}
