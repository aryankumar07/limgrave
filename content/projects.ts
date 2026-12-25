// Images: drop files in public/projects/<slug>/ named cover, hero, a, b, c… (the page images), or
// tile-1, tile-2… (one per entry in details, on /work/<slug>);
// any missing one shows a picsum placeholder. Open items in the copy are marked REPLACE.
// Order here is the order on the homepage. Optional fields (with, client, role, stack, link,
// awards) only show on the project page when filled in.
import type { StaticImageData } from "next/image";
import { picsum } from "@/lib/img";
import type { Img, Project } from "./types";

/** Cover sizes cycle through four aspect ratios so the home canvas feels varied. */
const COVERS: [number, number][] = [
  [1200, 900], // 4:3
  [900, 1200], // 3:4
  [1000, 1000], // 1:1
  [1280, 720], // 16:9
];

/** Imported, so sizes are read from the files and a replaced file gets a new URL, not a stale copy. */
const FILES = import.meta.glob<StaticImageData>(
  ["/public/projects/*/*.jpg", "/public/projects/*/*.jpeg", "/public/projects/*/*.png", "/public/projects/*/*.webp"],
  { eager: true, import: "default" },
);

/** The project's own image called `name`, or a placeholder of the given size. */
function photo(slug: string, name: string, w: number, h: number, alt: string): Img {
  const path = Object.keys(FILES).find((k) => k.startsWith(`/public/projects/${slug}/${name}.`));
  if (!path) return picsum(`${slug}-${name}`, w, h, alt);
  const file = FILES[path];
  return { src: file.src, w: file.width, h: file.height, alt };
}

function img(slug: string, n: string, w = 1600, h = 1000) {
  return photo(slug, n, w, h, `Project image ${n}`);
}

/** `body` is the page's two paragraphs: what it is, then how it works. */
type Seed = Omit<Project, "cover" | "hero" | "sides" | "details" | "blocks"> & {
  details: { title: string; body: string }[];
  body: [string, string];
  variant: 0 | 1 | 2;
};

function build(s: Seed, i: number): Project {
  const [cw, ch] = COVERS[i % COVERS.length];
  const { variant, body, ...p } = s;
  const blocksByVariant: Project["blocks"][] = [
    [
      { type: "text", heading: "The brief", body: body[0] },
      { type: "image", image: img(p.slug, "a"), size: "full" },
      { type: "text-image", body: body[1], image: img(p.slug, "b", 1000, 1250), side: "right" },
      { type: "image-pair", images: [img(p.slug, "c", 1000, 1250), img(p.slug, "d", 1000, 1250)] },
      { type: "gallery", images: ["e", "f", "g", "h"].map((n) => img(p.slug, n, 900, 1100)) },
    ],
    [
      { type: "text-image", body: body[0], image: img(p.slug, "a", 1000, 1250), side: "left" },
      { type: "image", image: img(p.slug, "b", 1400, 900), size: "inset", caption: "Detail of the interface" },
      { type: "text", heading: "Process", body: body[1] },
      { type: "gallery", images: ["c", "d", "e"].map((n) => img(p.slug, n, 900, 1100)) },
      { type: "image", image: img(p.slug, "f"), size: "full" },
    ],
    [
      { type: "image", image: img(p.slug, "a"), size: "full" },
      { type: "text", body: body[0] },
      { type: "image-pair", images: [img(p.slug, "b", 1000, 1250), img(p.slug, "c", 1000, 1250)] },
      { type: "text-image", body: body[1], image: img(p.slug, "d", 1000, 1250), side: "right" },
    ],
  ];
  return {
    ...p,
    cover: photo(p.slug, "cover", cw, ch, `${p.title} cover`),
    hero: photo(p.slug, "hero", 2000, 1125, `${p.title} hero`),
    sides: ["a", "b", "c", "d", "e", "f"].map((n) => img(p.slug, n, 900, 1100)),
    details: p.details.map((d, n) => ({ ...d, image: photo(p.slug, `tile-${n + 1}`, 1200, 1500, d.title) })),
    blocks: blocksByVariant[variant],
  };
}

const seeds: Seed[] = [
  {
    slug: "revord",
    title: "Revord",
    teaser: "A cross-platform desktop suite to record, capture and annotate your screen.",
    summary: "Screen recording that zooms in on what you are doing, so a tutorial needs less editing.",
    tags: ["app", "desktop"],
    year: "2025",
    with: "NetMods",
    stack: "Electron, React, Konva, FFmpeg",
    link: "https://www.revord.app",
    theme: { bg: "#1f2430", fg: "#e7e9ef" },
    workTheme: { bg: "#2b1d16", fg: "#f3e9dc", accent: "#d9683c" },
    details: [
      { title: "Record everything", body: "Recording, screenshots and annotation live in one desktop app for macOS, Windows and Linux." },
      { title: "Automatic zoom", body: "Clicks and key presses are logged while you record, then used to zoom in on the activity." },
      { title: "Edit on a timeline", body: "Effects and clips sit on a timeline, and annotations drawn on screen can remove themselves." },
    ],
    body: [
      "Revord puts recording, screenshots and annotation in one desktop app for macOS, Windows and Linux. It is made for tutorials, demos and presentations, where the recording is only half of the work.",
      "It logs mouse clicks and key presses with their timestamps while you record, then uses them to zoom in on the activity. Effects and clips are edited on a timeline, and annotations drawn on the screen can remove themselves.",
    ],
    variant: 0,
  },
  {
    slug: "drapes",
    title: "Drapes",
    teaser: "A library of animated canvas and WebGL backgrounds for the web.",
    summary: "Curtains up for animated canvases: tune a background live, then copy the code into your project.",
    tags: ["web", "open source"],
    year: "2025",
    with: "NetMods",
    stack: "Next.js, TypeScript, WebGL, Canvas",
    link: "https://www.drapes.cc",
    theme: { bg: "#e8dfe8", fg: "#2b2230" },
    workTheme: { bg: "#f3e9dc", fg: "#2b1d16", accent: "#c4552d" },
    details: [
      { title: "Open collection", body: "Interactive backgrounds, from dither and halftone studios to fractal trees and a three-body simulation." },
      { title: "Tune it live", body: "Colour, speed, density and shape are all controls you can adjust in the browser." },
      { title: "Copy the code", body: "One click copies ready-to-use code, written with plain canvas and shaders, with no extra dependency." },
    ],
    body: [
      "Drapes is an open-source collection of interactive backgrounds, from dither and halftone studios to fractal trees and a three-body simulation. Each one can be previewed and adjusted in the browser.",
      "Colour, speed, density and shape are all controls. When it looks right, one click copies ready-to-use code, written with plain canvas and shaders so there is no extra dependency to install.",
    ],
    variant: 1,
  },
  {
    slug: "jsawn",
    title: "Jsawn",
    teaser: "A fast, interactive JSON viewer for the terminal.",
    summary: "Large JSON documents, explored from the keyboard without leaving the terminal.",
    tags: ["cli", "open source"],
    year: "2026",
    stack: "Go",
    link: "https://www.jsawn.store/",
    theme: { bg: "#f5f2ed", fg: "#1d2b29" },
    workTheme: { bg: "#e8cdbb", fg: "#3a1f17", accent: "#9e3d22" },
    details: [
      { title: "Walk the tree", body: "A wall of JSON becomes a tree you can move through with vim-style keys." },
      { title: "Know your place", body: "The footer shows the jq path of your selection, and a flat view lists every leaf." },
      { title: "More than files", body: "Call HTTP endpoints, keep several sources open in tabs, and infer Go, TypeScript or Zod schemas." },
    ],
    body: [
      "Jsawn turns a wall of JSON into a tree you can move through with vim-style keys. Search opens the matching nodes for you, and a number key folds the whole document to that depth.",
      "The footer always shows the jq path of the current selection, and a flat view lists every leaf as a path and value. It can also call HTTP endpoints, keep several sources open in tabs, and infer Go, TypeScript or Zod schemas.",
    ],
    variant: 2,
  },
  {
    slug: "note-cli",
    title: "Note-CLI",
    teaser: "A todo manager that lives in the terminal and works offline.",
    summary: "Project tasks kept where the work already happens, one short command away.",
    tags: ["cli", "open source"],
    year: "2025",
    stack: "Node.js, Yargs",
    link: "https://github.com/aryankumar07/note_cli",
    theme: { bg: "#c9d8c5", fg: "#1c2a1d" },
    workTheme: { bg: "#dcb491", fg: "#2f1a12", accent: "#a23b1c" },
    details: [
      { title: "In the terminal", body: "The todo list lives where developers already spend their day, and it works without internet." },
      { title: "One list each", body: "Todos live in containers, so every project can have its own separate list." },
      { title: "Set priorities", body: "Tasks take a high, medium or low priority, and can be completed one by one or all at once." },
    ],
    body: [
      "Developers spend much of the day in a terminal, so Note-CLI keeps the todo list there too. It is published on npm and needs no internet connection once installed.",
      "Todos live in containers, so each project can have its own list. Tasks take a high, medium or low priority, and can be completed one at a time or all at once.",
    ],
    variant: 0,
  },
  {
    slug: "liurnia",
    title: "Liurnia",
    teaser: "My second portfolio, with a few easter eggs hidden in the interface.",
    summary: "The portfolio before this one: a single page with sound, changing backgrounds and things to find.",
    tags: ["web", "portfolio"],
    year: "2025",
    stack: "Next.js, Tailwind CSS, GSAP, Gemini",
    link: "https://tarnished.fyi",
    theme: { bg: "#dfe6ea", fg: "#18242b" },
    workTheme: { bg: "#f0dfc0", fg: "#35241a", accent: "#c06a1f" },
    details: [
      { title: "One page", body: "Projects, experience, skills and writing share one page that rewards anyone who taps around." },
      { title: "Sound and motion", body: "Hovering a project plays a sound and brings up its image, and themes switch from the keyboard." },
      { title: "Ask about me", body: "A Gemini-powered assistant was built to answer questions, next to posts with interactive examples." },
    ],
    body: [
      "Liurnia gathers projects, experience, skills and writing on one page, and rewards anyone who taps around. Hovering a project plays a sound and brings up its image.",
      "Themes switch from the keyboard through a view transition. Posts are written in MDX with interactive examples, and a Gemini-powered assistant was built to answer questions about me.",
    ],
    variant: 1,
  },
  {
    slug: "stormveil",
    title: "Stormveil",
    teaser: "My first portfolio, from college, kept exactly as I built it.",
    summary: "Where it started, preserved with all of its quirks.",
    tags: ["web", "portfolio"],
    year: "2024", // REPLACE: a guess, the source for this site was not available
    stack: "React, Vite",
    link: "https://grace.tarnished.fyi",
    theme: { bg: "#3b3a2e", fg: "#ecead9" },
    workTheme: { bg: "#4a2118", fg: "#f6e3d0", accent: "#e08a4f" },
    details: [
      { title: "Aryan's Lair", body: "My first site went online under this name, made in college to introduce myself." },
      { title: "Learning in public", body: "It holds what I was learning then, including a long walk through regular expressions." },
      { title: "Left as it was", body: "I kept it untouched, as a marker for how far the later sites have come." },
    ],
    body: [
      "Stormveil went online as Aryan's Lair, the first site I made to introduce myself. It holds what I was learning at the time, including a long walk through regular expressions.",
      "I left it as it was instead of tidying it up. It is a useful marker for how far the later sites have come.",
    ],
    variant: 2,
  },
];

export const projects: Project[] = seeds.map(build);
