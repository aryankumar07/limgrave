import type { Site } from "./types";

export const site: Site = {
  name: "Aryan",
  role: "Software developer",
  // TODO: placeholder. Set the real domain before launch, or search engines get sent to example.com.
  url: "https://example.com",
  descriptions: {
    home: "Portfolio of Aryan, a software developer in Bengaluru who builds desktop apps, web libraries and terminal tools with React, TypeScript and Go.",
    information:
      "About Aryan, a software developer in Bengaluru, India: work at UIDAI and YogLabs AI, and side projects like Revord, Drapes and Jsawn.",
  },
  tagline: "Software developer. Yes, you can click that.",
  email: "aryan.pageme@gmail.com",
  location: "Bengaluru",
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
  cutout: {
    src: "/information/cutout.webp",
    depth: "/information/depth.webp",
    w: 1600,
    h: 976,
    alt: "Aryan in front of snowy mountains",
  },
  // Shown before "Hello" in the first-visit intro; alternate scripts so each cut reads.
  greetings: ["Hola", "Bonjour", "こんにちは", "Ciao", "नमस्ते", "Привет", "你好", "Olá", "안녕하세요", "Hallo", "مرحبا", "Merhaba"],
};
