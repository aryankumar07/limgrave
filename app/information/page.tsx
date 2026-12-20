import type { Metadata } from "next";
import Image from "next/image";
import { RichParagraph } from "@/components/info/RichParagraph";
import { Section } from "@/components/info/Section";
import { PageTransition } from "@/components/motion/PageTransition";
import { SmoothScroll } from "@/components/motion/SmoothScroll";
import { Reveal } from "@/components/project/Reveal";
import { site } from "@/content/site";

export const metadata: Metadata = {
  title: `Information — ${site.name}`,
  description: `${site.name}, ${site.tagline}, ${site.location}.`,
};

export default function Information() {
  const { portrait } = site;
  return (
    <PageTransition>
      <SmoothScroll />
      <main className="info">
        <Section label="Bio">
          {site.bio.map((p, i) => (
            <RichParagraph key={i} text={p} className={i === 0 ? "t-lede" : "body-lg mt-6"} />
          ))}
        </Section>

        <figure className="info-portrait">
          <Reveal kind="image" className="pic">
            <Image src={portrait.src} alt={portrait.alt} width={portrait.w} height={portrait.h} sizes="(max-width: 900px) 80vw, 30vw" />
          </Reveal>
          <figcaption className="t-header text-fg-2 mt-3">
            {portrait.caption} — {site.name}
          </figcaption>
        </figure>

        <Section label="Practice">
          <ul className="t-lede">
            {site.practice.items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <p className="body-lg mt-8">{site.practice.statement}</p>
        </Section>

        <Section label="Selected clients">
          <p className="clients body-lg">
            {site.clients.map((c, i) => (
              <span key={c}>
                {i > 0 ? <span className="text-fg-3"> · </span> : null}
                {c}
              </span>
            ))}
          </p>
        </Section>

        <Section label="Recognitions">
          <ul className="recognitions">
            {site.recognitions.map((r) => (
              <li key={r.label}>
                <span className="tabular text-fg-2">{r.count}</span>
                <span>{r.label}</span>
              </li>
            ))}
          </ul>
        </Section>

        <Section label="Elsewhere">
          <ul className="socials">
            <li>
              <a href={`mailto:${site.email}`} className="inline-link" data-cursor="link">
                Email
              </a>
            </li>
            {site.socials.map((s) => (
              <li key={s.label}>
                <a href={s.href} target="_blank" rel="noreferrer" className="inline-link" data-cursor="link">
                  {s.label}
                </a>
              </li>
            ))}
          </ul>
        </Section>
      </main>
    </PageTransition>
  );
}
