import { describe, expect, it } from "vitest";
import { getNextProject, getProject, getProjects } from "./projects";
import { picsum } from "./img";
import { site } from "@/content/site";

describe("projects content", () => {
  const projects = getProjects();

  it("lists the projects in homepage order with url-safe slugs", () => {
    const slugs = projects.map((p) => p.slug);
    expect(slugs).toEqual(["revord", "drapes", "jsawn", "note-cli", "liurnia", "stormveil"]);
    for (const s of slugs) expect(s).toMatch(/^[a-z0-9-]+$/);
  });

  it("finds a project by slug and returns undefined for unknown slugs", () => {
    expect(getProject(projects[3].slug)?.title).toBe(projects[3].title);
    expect(getProject("nope")).toBeUndefined();
  });

  it("wraps next project from last to first", () => {
    expect(getNextProject(projects[projects.length - 1].slug).slug).toBe(projects[0].slug);
    expect(getNextProject(projects[0].slug).slug).toBe(projects[1].slug);
  });

  it("gives every project valid theme colours and enough blocks", () => {
    for (const p of projects) {
      expect(p.theme.bg).toMatch(/^#[0-9a-f]{6}$/i);
      expect(p.theme.fg).toMatch(/^#[0-9a-f]{6}$/i);
      for (const c of Object.values(p.workTheme)) expect(c).toMatch(/^#[0-9a-f]{6}$/i);
      expect(p.sides).toHaveLength(6);
      expect(p.details.length).toBeGreaterThanOrEqual(1);
      expect(new Set(p.details.map((d) => d.image.src)).size).toBe(p.details.length);
      expect(p.blocks.length).toBeGreaterThanOrEqual(3);
      for (const b of p.blocks) {
        if (b.type === "gallery") {
          expect(b.images.length).toBeGreaterThanOrEqual(3);
          expect(b.images.length).toBeLessThanOrEqual(4);
        }
      }
    }
  });

  it("uses every block type somewhere", () => {
    const types = new Set(projects.flatMap((p) => p.blocks.map((b) => b.type)));
    expect([...types].sort()).toEqual(["gallery", "image", "image-pair", "text", "text-image"]);
  });

  it("contains none of the reference site's identity", () => {
    expect(JSON.stringify({ site, projects })).not.toMatch(/yannice|berthault/i);
  });
});

describe("picsum", () => {
  it("builds a seeded picsum URL", () => {
    expect(picsum("a", 800, 600, "x")).toEqual({
      src: "https://picsum.photos/seed/a/800/600",
      w: 800,
      h: 600,
      alt: "x",
    });
  });
});

describe("isKnownProjectPath", () => {
  it("accepts known project slugs, with or without a trailing slash", async () => {
    const { isKnownProjectPath } = await import("./projects");
    expect(isKnownProjectPath("/project/revord")).toBe(true);
    expect(isKnownProjectPath("/project/revord/")).toBe(true);
    expect(isKnownProjectPath("/work/revord")).toBe(true);
  });
  it("rejects unknown slugs and deeper paths", async () => {
    const { isKnownProjectPath } = await import("./projects");
    expect(isKnownProjectPath("/project/nope")).toBe(false);
    expect(isKnownProjectPath("/work/nope")).toBe(false);
    expect(isKnownProjectPath("/project/revord/extra")).toBe(false);
  });
});
