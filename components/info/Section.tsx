import type { ReactNode } from "react";
import { Reveal } from "@/components/project/Reveal";

/** Editorial row: small label on the left (3/12), content on the right (7/12). */
export function Section({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Reveal kind="text" className="info-section">
      <h2 className="t-label text-fg-2 info-label">{label}</h2>
      <div className="info-body">{children}</div>
    </Reveal>
  );
}
