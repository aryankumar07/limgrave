"use client";

import NextError from "next/error";
import posthog from "posthog-js";
import { useEffect } from "react";

// Next.js catches render errors before PostHog's exception autocapture can see them.
export default function GlobalError({ error }: { error: Error & { digest?: string } }) {
  useEffect(() => {
    posthog.captureException(error);
  }, [error]);

  return (
    <html lang="en">
      <body>
        {/* The default Next.js error page */}
        <NextError statusCode={0} />
      </body>
    </html>
  );
}
