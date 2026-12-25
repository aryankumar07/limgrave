// REPLACE: apart from socials and bio, this file is placeholder content — swap in your own details.
import { picsum } from "@/lib/img";
import type { Site } from "./types";

export const site: Site = {
  name: "Aryan",
  role: "Software developer",
  tagline: "Software developer. Yes, you can click that.",
  email: "hello@example.com",
  location: "Your City",
  socials: [
    // Lowercase: on /information these letters fly in from the bio, which has few capitals.
    { label: "twitter", href: "https://x.com/Monkey_d_aryan" },
    { label: "github", href: "https://github.com/aryankumar07" },
    { label: "linkedin", href: "https://www.linkedin.com/in/aryan-kumar-45b2a0236" },
  ],
  bio: [
    [
      "Hi, I'm ",
      { text: "Aryan" },
      ". I'm a software engineer in Bengaluru, India, and I build things across the whole stack. By day I'm at ",
      { text: "UIDAI" },
      ", the organisation behind Aadhaar, working with Flutter, React and Java. Before that I was at ",
      { text: "YogLabs AI" },
      ", making GIS software nicer to use and teaching it to draw cloud-based raster data with a Zarr layer, React and some GLSL shaders.",
    ],
    [
      "After hours I make my own things, start to finish. The big one right now is ",
      { text: "Revord", href: "/work/revord" },
      ", a cross-platform desktop app that records, captures and annotates your screen, and does the zooming for you. Then there's ",
      { text: "Drapes", href: "/work/drapes" },
      ", a library of animated canvas and WebGL backgrounds with ",
      { text: "zero dependencies" },
      ". I make both with Dharmesh Kumar.",
    ],
    [
      "Some of my tools never leave the terminal. ",
      { text: "Jsawn", href: "/work/jsawn" },
      " is written in Go and turns a giant JSON file into a tree you can fold, search and move through with Vim-style keys. Ask nicely and it writes your Go, TypeScript or Zod schemas too. It was only meant to be a simple formatter. It ",
      { text: "got out of hand" },
      ".",
    ],
    [
      "My toolbox: React, Next.js, TypeScript and Flutter up front, Java, Node.js, Express and Bun at the back, PostgreSQL and MongoDB for data, and Prisma and Drizzle in between. But what I really care about is the stuff you ",
      { text: "feel but never see" },
      ": small bundles, smooth frames, few dependencies, and shortcuts that do what your hands expect.",
    ],
    [
      "I started with Swift, got sidetracked by game development, and studied Electronics and Communication Engineering at IIIT Kota. One habit stuck: pick up a language or tool I don't know, and make something useful with it. Or at least something ",
      { text: "fun" },
      ".",
    ],
    [
      "When I'm not at the editor I'm probably playing ",
      { text: "Elden Ring" },
      ", reading, travelling, or working through a very long list of films and series. That might explain the name of this site. And the ",
      { text: "easter eggs" },
      ". No, I won't tell you where they are.",
    ],
  ],
  portrait: {
    ...picsum("portrait-you", 900, 1200, "Portrait of Aryan"),
    caption: "Fig. 01",
  },
  cutout: {
    src: "/information/cutout.webp",
    depth: "/information/depth.webp",
    w: 1600,
    h: 976,
    alt: "Aryan in front of snowy mountains",
  },
  practice: {
    items: ["Websites & platforms", "Interactive experiences", "Design systems", "Motion & prototypes"],
    statement:
      "A practice built on craft and curiosity: every project is a chance to find the one interaction that makes it memorable, then make it feel effortless.",
  },
  clients: Array.from({ length: 20 }, (_, i) => `Client ${["One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen", "Twenty"][i]}`),
  recognitions: [
    { count: "x06", label: "Awwwards — Site of the Day" },
    { count: "x04", label: "FWA — Site of the Day" },
    { count: "x09", label: "Awwwards — Honorable Mention" },
    { count: "x02", label: "CSS Design Awards — Site of the Day" },
    { count: "2023–", label: "Independent designer & developer" },
    { count: "2019–23", label: "Senior designer, A Studio" },
  ],
  // Shown before "Hello" in the first-visit intro; alternate scripts so each cut reads.
  greetings: ["Hola", "Bonjour", "こんにちは", "Ciao", "नमस्ते", "Привет", "你好", "Olá", "안녕하세요", "Hallo", "مرحبا", "Merhaba"],
};
