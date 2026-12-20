import type { RichText } from "@/content/types";

export function RichParagraph({ text, className = "" }: { text: RichText; className?: string }) {
  return (
    <p className={className}>
      {text.map((part, i) =>
        typeof part === "string" ? (
          part
        ) : (
          <a key={i} href={part.href} target="_blank" rel="noreferrer" className="inline-link" data-cursor="link">
            {part.text}
          </a>
        ),
      )}
    </p>
  );
}
