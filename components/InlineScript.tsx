"use client";

/**
 * Inline script that runs on hard navigations (server HTML) and stays inert on client
 * renders, where React would warn about <script>. Pattern from Next's
 * "preventing flash before hydration" guide.
 */
export function InlineScript({ html }: { html: string }) {
  return (
    <script
      type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
