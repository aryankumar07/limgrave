export type Img = { src: string; w: number; h: number; alt: string };

/** A paragraph: plain strings and inline links. */
export type RichText = (string | { text: string; href: string })[];

export type Block =
  | { type: "text"; heading?: string; body: string }
  | { type: "image"; image: Img; size: "full" | "inset"; caption?: string }
  | { type: "text-image"; body: string; image: Img; side: "left" | "right" }
  | { type: "image-pair"; images: [Img, Img] }
  | { type: "gallery"; images: Img[] };

export type Project = {
  slug: string;
  title: string;
  teaser: string;
  summary: string;
  tags: string[];
  year: string;
  with?: string;
  client?: string;
  role?: string;
  stack?: string;
  link?: string;
  theme: { bg: string; fg: string };
  cover: Img;
  hero: Img;
  awards?: string[];
  blocks: Block[];
};

export type Site = {
  name: string;
  /** Used in page titles and descriptions. */
  role: string;
  /** The line under the name on the home page; clicking it plays a sound. */
  tagline: string;
  email: string;
  location: string;
  socials: { label: string; href: string }[];
  bio: RichText[];
  portrait: Img & { caption: string };
  practice: { items: string[]; statement: string };
  clients: string[];
  recognitions: { count?: string; label: string }[];
  /** Shown in the first-visit intro before the final "Hello" (added by code). */
  greetings: string[];
};
