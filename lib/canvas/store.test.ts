import { describe, expect, it } from "vitest";
import { canvasStore, initialView, resetCanvasStore } from "./store";

describe("initialView", () => {
  it("opens in list on mobile", () => expect(initialView({ w: 390, h: 844, mobile: true })).toBe("list"));
  it("opens in explore on desktop", () => expect(initialView({ w: 1440, h: 900, mobile: false })).toBe("explore"));
});

describe("canvasStore", () => {
  it("keeps view and offset between imports and resets on demand", async () => {
    canvasStore.view = "grid";
    canvasStore.offset = { x: 12, y: -40 };
    canvasStore.hasVisited = true;
    const again = (await import("./store")).canvasStore;
    expect(again.view).toBe("grid");
    expect(again.offset).toEqual({ x: 12, y: -40 });
    resetCanvasStore();
    expect(again.view).toBeNull();
    expect(again.offset).toEqual({ x: 0, y: 0 });
    expect(again.hasVisited).toBe(false);
  });
});
