"use client";
import { useRef, useState } from "react";
import { cutFamily, stepSequence } from "@/lib/cuts";
import { isFinePointerDesktop, prefersReducedMotion } from "@/lib/media";

const STEP_MS = 60;
const HOLD_MS = 1200;

/** Desktop: copies the email and morphs its label through the Redaction cuts. Touch: mailto. */
export function ContactLink({ email }: { email: string }) {
  const [label, setLabel] = useState("Contact");
  const [cut, setCut] = useState(0);
  const busy = useRef(false);

  async function onClick(e: React.MouseEvent<HTMLAnchorElement>) {
    if (!isFinePointerDesktop() || busy.current) return;
    e.preventDefault();
    try {
      await navigator.clipboard.writeText(email);
    } catch {
      window.location.href = `mailto:${email}`;
      return;
    }
    busy.current = true;
    if (prefersReducedMotion()) {
      setLabel("Copied");
      setTimeout(() => {
        setLabel("Contact");
        busy.current = false;
      }, HOLD_MS);
      return;
    }
    const up = stepSequence(0, 6);
    const down = stepSequence(6, 0);
    let t = 0;
    up.forEach((c) => setTimeout(() => setCut(c), (t += STEP_MS)));
    setTimeout(() => setLabel("Copied"), t);
    down.forEach((c) => setTimeout(() => setCut(c), (t += STEP_MS)));
    t += HOLD_MS;
    up.forEach((c) => setTimeout(() => setCut(c), (t += STEP_MS)));
    setTimeout(() => setLabel("Contact"), t);
    down.forEach((c) => setTimeout(() => setCut(c), (t += STEP_MS)));
    setTimeout(() => (busy.current = false), t);
  }

  return (
    <a
      href={`mailto:${email}`}
      onClick={onClick}
      className="u-link t-header inline-block min-w-[4.6em]"
      style={{ fontFamily: cut ? cutFamily(cut) : undefined }}
      data-cursor="link"
      aria-live="polite"
    >
      {label}
    </a>
  );
}
