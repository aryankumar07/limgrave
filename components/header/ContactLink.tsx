"use client";
import posthog from "posthog-js";
import { useRef, useState } from "react";
import { SNAP_HOLD_MS, cutFamily, snapSchedule } from "@/lib/cuts";
import { isFinePointerDesktop, prefersReducedMotion } from "@/lib/media";

const HOLD_MS = 1200;

/** Desktop: copies the email and morphs its label through the Redaction cuts. Touch: mailto. */
export function ContactLink({ email }: { email: string }) {
  const [label, setLabel] = useState("Contact");
  const [cut, setCut] = useState(0);
  const busy = useRef(false);

  async function onClick(e: React.MouseEvent<HTMLAnchorElement>) {
    if (!isFinePointerDesktop() || busy.current) {
      posthog.capture("contact_email_clicked", { method: "mailto" });
      return;
    }
    e.preventDefault();
    try {
      await navigator.clipboard.writeText(email);
    } catch {
      posthog.capture("contact_email_clicked", { method: "mailto" });
      window.location.href = `mailto:${email}`;
      return;
    }
    posthog.capture("contact_email_clicked", { method: "clipboard" });
    busy.current = true;
    if (prefersReducedMotion()) {
      setLabel("Copied");
      setTimeout(() => {
        setLabel("Contact");
        busy.current = false;
      }, HOLD_MS);
      return;
    }
    // The label changes as the hold ends, so the new word is the one that heals.
    const steps = snapSchedule();
    const snapTo = (next: string, start: number) => {
      steps.forEach(({ cut, at }) => setTimeout(() => setCut(cut), start + at));
      setTimeout(() => setLabel(next), start + SNAP_HOLD_MS);
      return start + steps[steps.length - 1].at;
    };
    const copied = snapTo("Copied", 0);
    const done = snapTo("Contact", copied + HOLD_MS);
    setTimeout(() => (busy.current = false), done);
  }

  return (
    <a
      href={`mailto:${email}`}
      onClick={onClick}
      className="u-link t-header inline-block min-w-[4.6em]"
      style={{ fontFamily: cut ? cutFamily(cut) : undefined }}
      data-cursor="link"
      data-own-cuts
      data-roll
      aria-live="polite"
    >
      <span className="roll-label inline-block">{label}</span>
    </a>
  );
}
