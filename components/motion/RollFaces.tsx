"use client";
import { useEffect, useRef } from "react";
import { isFinePointerDesktop } from "@/lib/media";

/** A little longer than the CSS roll (`.roll-label`, `.roll-face`), so a face is gone before removal. */
const REMOVE_MS = 500;

type Face = { el: HTMLElement; mirror: MutationObserver; timer: number };

/**
 * Hovering a `[data-roll]` control rolls it like a die: its `.roll-label` tips up and away while a
 * face in the opposite theme comes up from below. The faces live in this layer, not in the controls,
 * because the header and view switch blend with `difference`, which would turn a solid face into a
 * negative of the photo behind it. The listeners are on the document, like ClickCuts.
 */
export function RollFaces() {
  const layer = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const faces = new Map<HTMLElement, Face>();

    /** Copies the label's text, cut and position: clicks change all three while it is rolled. */
    const sync = (control: HTMLElement, el: HTMLElement) => {
      // A page change can remove the control mid-click; it then measures 0, so the face stays put.
      if (!control.isConnected) return;
      const label = control.querySelector<HTMLElement>(".roll-label");
      if (!label) return;
      el.replaceChildren(...label.cloneNode(true).childNodes);
      el.style.fontFamily = control.style.fontFamily;
      el.style.letterSpacing = control.style.letterSpacing;
      // Offsets ignore the label's own transform, which is mid-roll here.
      const box = control.getBoundingClientRect();
      el.style.left = `${Math.round(box.left + label.offsetLeft + label.offsetWidth / 2 - el.offsetWidth / 2)}px`;
      el.style.top = `${Math.round(box.top + label.offsetTop + label.offsetHeight / 2 - el.offsetHeight / 2)}px`;
    };

    const rollIn = (control: HTMLElement) => {
      let face = faces.get(control);
      if (!face) {
        const el = document.createElement("span");
        el.className = `roll-face ${control.classList.contains("t-label") ? "t-label" : "t-header"}`;
        layer.current?.append(el);
        const mirror = new MutationObserver(() => sync(control, el));
        mirror.observe(control, { attributeFilter: ["style"], childList: true, characterData: true, subtree: true });
        face = { el, mirror, timer: 0 };
        faces.set(control, face);
        sync(control, el); // Also lays the face out in its start pose, so the roll transitions.
      }
      window.clearTimeout(face.timer);
      control.dataset.rolled = "";
      face.el.dataset.rolled = "";
    };

    const remove = (control: HTMLElement, face: Face) => {
      window.clearTimeout(face.timer);
      face.mirror.disconnect();
      face.el.remove();
      faces.delete(control);
    };

    const rollOut = (control: HTMLElement, face: Face) => {
      if (!("rolled" in face.el.dataset)) return;
      delete control.dataset.rolled;
      delete face.el.dataset.rolled;
      face.timer = window.setTimeout(() => remove(control, face), REMOVE_MS);
    };

    // One handler for both directions: it also catches controls that a page change removed.
    const onOver = (e: PointerEvent) => {
      const control = (e.target as Element).closest<HTMLElement>("[data-roll]");
      faces.forEach((face, c) => c !== control && rollOut(c, face));
      if (control && e.pointerType !== "touch" && isFinePointerDesktop()) rollIn(control);
    };
    const onLeave = () => faces.forEach((face, c) => rollOut(c, face));

    const html = document.documentElement;
    document.addEventListener("pointerover", onOver);
    html.addEventListener("pointerleave", onLeave);
    return () => {
      document.removeEventListener("pointerover", onOver);
      html.removeEventListener("pointerleave", onLeave);
      faces.forEach((face, c) => {
        delete c.dataset.rolled;
        remove(c, face);
      });
    };
  }, []);

  return <div ref={layer} className="roll-layer" style={{ viewTransitionName: "roll-faces" }} aria-hidden />;
}
