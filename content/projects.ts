// REPLACE: placeholder projects — swap titles, copy, images and colours for your own work.
// Order here is the order on the homepage. Optional fields (with, client, role, stack, link,
// awards) only show on the project page when filled in.
import { picsum } from "@/lib/img";
import type { Project } from "./types";

const LOREM =
  "Placeholder copy. Describe the brief, the idea and what made this project different — the constraint you turned into the concept, and how it was carried into the final piece.";
const LOREM_2 =
  "A second paragraph for process: early explorations, the design system, the motion language, and the technical choices that made it work on every screen.";

/** Cover sizes cycle through four aspect ratios so the home canvas feels varied. */
const COVERS: [number, number][] = [
  [1200, 900], // 4:3
  [900, 1200], // 3:4
  [1000, 1000], // 1:1
  [1280, 720], // 16:9
];

function img(slug: string, n: string, w = 1600, h = 1000) {
  return picsum(`${slug}-${n}`, w, h, `Project image ${n}`);
}

type Seed = Omit<Project, "cover" | "hero" | "blocks"> & { variant: 0 | 1 | 2 };

function build(s: Seed, i: number): Project {
  const [cw, ch] = COVERS[i % COVERS.length];
  const { variant, ...p } = s;
  const blocksByVariant: Project["blocks"][] = [
    [
      { type: "text", heading: "The brief", body: LOREM },
      { type: "image", image: img(p.slug, "a"), size: "full" },
      { type: "text-image", body: LOREM_2, image: img(p.slug, "b", 1000, 1250), side: "right" },
      { type: "image-pair", images: [img(p.slug, "c", 1000, 1250), img(p.slug, "d", 1000, 1250)] },
      { type: "gallery", images: ["e", "f", "g", "h"].map((n) => img(p.slug, n, 900, 1100)) },
    ],
    [
      { type: "text-image", body: LOREM, image: img(p.slug, "a", 1000, 1250), side: "left" },
      { type: "image", image: img(p.slug, "b", 1400, 900), size: "inset", caption: "Detail of the interface" },
      { type: "text", heading: "Process", body: LOREM_2 },
      { type: "gallery", images: ["c", "d", "e"].map((n) => img(p.slug, n, 900, 1100)) },
      { type: "image", image: img(p.slug, "f"), size: "full" },
    ],
    [
      { type: "image", image: img(p.slug, "a"), size: "full" },
      { type: "text", body: LOREM },
      { type: "image-pair", images: [img(p.slug, "b", 1000, 1250), img(p.slug, "c", 1000, 1250)] },
      { type: "text-image", body: LOREM_2, image: img(p.slug, "d", 1000, 1250), side: "right" },
    ],
  ];
  return {
    ...p,
    cover: picsum(`${p.slug}-cover`, cw, ch, `${p.title} cover`),
    hero: picsum(`${p.slug}-hero`, 2000, 1125, `${p.title} hero`),
    blocks: blocksByVariant[variant],
  };
}

const seeds: Seed[] = [
  { slug: "project-one", title: "Project One", teaser: "An immersive gallery for a digital art collective.", summary: "A browsable, living gallery where every artwork reacts to its visitors.", tags: ["web", "3d"], year: "2026", with: "A Studio", client: "Client One", role: "Art direction, Design, Development", stack: "Next.js, three.js, GSAP", link: "https://example.com/", awards: ["Awwwards Site of the Day", "FWA of the Day"], theme: { bg: "#e9e4dc", fg: "#2a2723" }, variant: 0 },
  { slug: "project-two", title: "Project Two", teaser: "A playful campaign site with a small game inside.", summary: "A summer campaign turned into a two-minute game people actually finished.", tags: ["web", "game"], year: "2025", client: "Client Two", role: "Design, Motion", stack: "Astro, PixiJS", theme: { bg: "#f2b28c", fg: "#2b1a12" }, variant: 1 },
  { slug: "project-three", title: "Project Three", teaser: "Identity and website for an independent winery.", summary: "A quiet, editorial identity that lets the landscape do the talking.", tags: ["brand", "web"], year: "2025", with: "A Studio", client: "Client Three", role: "Art direction, Design", theme: { bg: "#3b3a2e", fg: "#ecead9" }, variant: 2 },
  { slug: "project-four", title: "Project Four", teaser: "A product dashboard used by thousands every day.", summary: "Turning a dense data product into something calm and fast.", tags: ["app"], year: "2024", client: "Client Four", role: "Product design, Front-end", stack: "React, D3", theme: { bg: "#dfe6ea", fg: "#18242b" }, variant: 0 },
  { slug: "project-five", title: "Project Five", teaser: "An editorial platform for long-form stories.", summary: "A reading experience designed around rhythm, typography and pace.", tags: ["editorial", "web"], year: "2024", role: "Design, Development", stack: "Next.js, Sanity", link: "https://example.com/", theme: { bg: "#f4efe6", fg: "#26221d" }, variant: 1 },
  { slug: "project-six", title: "Project Six", teaser: "A 3D configurator for a design object.", summary: "Real-time materials and lighting so customers can see it in their own room.", tags: ["3d", "web"], year: "2024", with: "Agency Two", client: "Client Six", role: "Creative development", stack: "three.js, WebGL", awards: ["Awwwards Honorable Mention"], theme: { bg: "#1f2430", fg: "#e7e9ef" }, variant: 2 },
  { slug: "project-seven", title: "Project Seven", teaser: "Motion identity for a music festival.", summary: "A motion system that scales from a phone story to a stage screen.", tags: ["motion", "brand"], year: "2023", client: "Client Seven", role: "Motion design", theme: { bg: "#c9d8c5", fg: "#1c2a1d" }, variant: 0 },
  { slug: "project-eight", title: "Project Eight", teaser: "A virtual showroom for a fashion house.", summary: "A collection presented as a space you can wander, not a grid you scroll.", tags: ["web", "3d"], year: "2023", with: "A Studio", client: "Client Eight", role: "Art direction, UI", theme: { bg: "#e8dfe8", fg: "#2b2230" }, variant: 1 },
  { slug: "project-nine", title: "Project Nine", teaser: "A portfolio system for a group of photographers.", summary: "One flexible template, twelve very different photographers.", tags: ["web", "editorial"], year: "2022", role: "Design, Development", stack: "SvelteKit", theme: { bg: "#ece8e1", fg: "#22201c" }, variant: 2 },
  { slug: "project-ten", title: "Project Ten", teaser: "An interactive installation for a museum.", summary: "A room-scale piece that turns visitors' movement into drawings.", tags: ["3d", "motion"], year: "2022", with: "Agency Three", client: "Client Ten", role: "Interaction design", theme: { bg: "#2d2a26", fg: "#efe9df" }, variant: 0 },
  { slug: "project-eleven", title: "Project Eleven", teaser: "A mobile app for slow travel.", summary: "Trip planning that feels like flipping through a notebook.", tags: ["app", "brand"], year: "2021", client: "Client Eleven", role: "Product design", stack: "React Native", theme: { bg: "#f3e3b3", fg: "#2c2510" }, variant: 1 },
  { slug: "project-twelve", title: "Project Twelve", teaser: "A launch site for an electric vehicle.", summary: "A scroll-driven story that builds the car piece by piece.", tags: ["web", "motion"], year: "2021", with: "Agency Two", client: "Client Twelve", role: "Design, Motion", awards: ["FWA of the Day"], theme: { bg: "#d4dbe4", fg: "#151c26" }, variant: 2 },
];

export const projects: Project[] = seeds.map(build);
