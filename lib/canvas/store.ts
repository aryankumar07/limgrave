import type { View, Viewport } from "./layout";

/**
 * Home canvas state that must outlive the page component (back-navigation restores
 * it). In memory only: a fresh visit (new page load) starts over, as the spec asks.
 */
export const canvasStore: { view: View | null; offset: { x: number; y: number }; hasVisited: boolean } = {
  view: null,
  offset: { x: 0, y: 0 },
  hasVisited: false,
};

export function resetCanvasStore(): void {
  canvasStore.view = null;
  canvasStore.offset = { x: 0, y: 0 };
  canvasStore.hasVisited = false;
}

export function initialView(vp: Viewport): View {
  return vp.mobile ? "list" : "explore";
}
