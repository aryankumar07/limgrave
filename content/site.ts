// REPLACE: everything in this file is placeholder content — swap in your own details.
import { picsum } from "@/lib/img";
import type { Site } from "./types";

export const site: Site = {
  name: "Aryan",
  role: "Software developer",
  tagline: "Software developer. Yes, you can click that.",
  email: "hello@example.com",
  location: "Your City",
  socials: [
    { label: "LinkedIn", href: "https://www.linkedin.com/" },
    { label: "Instagram", href: "https://www.instagram.com/" },
    { label: "GitHub", href: "https://github.com/" },
  ],
  bio: [
    [
      "Aryan is an independent designer and creative developer based in Your City. For the past few years they have built websites, interactive experiences and digital products, first at ",
      { text: "a studio", href: "https://example.com/" },
      ", now independently with brands and agencies.",
    ],
    [
      "Their work sits between design and code: art direction, interface design, motion and front-end development, carried from the first sketch to production. Some of it has been recognised by ",
      { text: "the industry", href: "https://example.com/" },
      ".",
    ],
  ],
  portrait: {
    ...picsum("portrait-you", 900, 1200, "Portrait of Aryan"),
    caption: "Fig. 01",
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
