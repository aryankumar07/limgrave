export type Img = { src: string; w: number; h: number; alt: string };

/** A paragraph: plain strings, inline links, and key words (no href), which are set in a rough cut. */
export type RichText = (string | { text: string; href?: string })[];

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
  /** Two paragraphs: what it is, then how it works. */
  body: [string, string];
  /** Colours of /work/<slug>; accent is the slab that reveals the text. */
  workTheme: { bg: string; fg: string; accent: string };
  cover: Img;
  /** The six small images that rise beside the title on /work/<slug>. */
  sides: Img[];
  /** One tile each on /work/<slug>. Keep titles short; bodies read best at 12-20 words. */
  details: { title: string; body: string; image: Img }[];
  awards?: string[];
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
  /** The cutout on /information and its depth map (light = near), same size. */
  cutout: Img & { depth: string };
  practice: { items: string[]; statement: string };
  clients: string[];
  recognitions: { count?: string; label: string }[];
  /** Shown in the first-visit intro before the final "Hello" (added by code). */
  greetings: string[];
};
