import Image from "next/image";
import type { Block, Img } from "@/content/types";
import { Reveal } from "./Reveal";

function Pic({ img, sizes, className = "" }: { img: Img; sizes: string; className?: string }) {
  return (
    <Reveal kind="image" className={`pic ${className}`}>
      <Image src={img.src} alt={img.alt} width={img.w} height={img.h} sizes={sizes} />
    </Reveal>
  );
}

export function Blocks({ blocks }: { blocks: Block[] }) {
  return (
    <div className="blocks">
      {blocks.map((b, i) => {
        switch (b.type) {
          case "text":
            return (
              <Reveal key={i} kind="text" className="block-text">
                {b.heading ? <h2 className="t-label text-fg-2 mb-4">{b.heading}</h2> : null}
                <p className="body-lg">{b.body}</p>
              </Reveal>
            );
          case "image":
            return (
              <figure key={i} className={b.size === "full" ? "block-full" : "block-inset"}>
                <Pic img={b.image} sizes={b.size === "full" ? "100vw" : "(max-width: 768px) 100vw, 66vw"} />
                {b.caption ? <figcaption className="t-header text-fg-2 mt-3">{b.caption}</figcaption> : null}
              </figure>
            );
          case "text-image":
            return (
              <div key={i} className={`block-text-image ${b.side === "left" ? "is-left" : ""}`}>
                <Reveal kind="text" className="tti-text">
                  <p className="body-lg">{b.body}</p>
                </Reveal>
                <Pic img={b.image} sizes="(max-width: 768px) 100vw, 50vw" className="tti-image" />
              </div>
            );
          case "image-pair":
            return (
              <div key={i} className="block-pair">
                {b.images.map((img, k) => (
                  <Pic key={k} img={img} sizes="(max-width: 768px) 100vw, 50vw" />
                ))}
              </div>
            );
          case "gallery":
            return (
              <div key={i} className="block-gallery" style={{ ["--cols" as string]: b.images.length }}>
                {b.images.map((img, k) => (
                  <Pic key={k} img={img} sizes="(max-width: 768px) 50vw, 25vw" />
                ))}
              </div>
            );
        }
      })}
    </div>
  );
}
