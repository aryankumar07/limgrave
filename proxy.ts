import { SeverityNumber } from "@opentelemetry/api-logs";
import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";
import { flushPostHogLogs, posthogLogger } from "@/lib/posthog-logs";
import { isKnownProjectPath } from "@/lib/projects";

/*
 * With Cache Components a not-found streamed from the page keeps HTTP 200 (plus a
 * noindex tag). Checking the slug here, before streaming starts, gives a real 404
 * by rewriting to a path no route matches.
 */
export function proxy(request: NextRequest, event: NextFetchEvent) {
  if (!isKnownProjectPath(request.nextUrl.pathname)) {
    posthogLogger?.emit({
      body: "Unknown work project requested",
      severityNumber: SeverityNumber.WARN,
      severityText: "WARN",
      attributes: { route: "/work/:slug*", status_code: 404 },
    });
    event.waitUntil(flushPostHogLogs());
    return NextResponse.rewrite(new URL("/__not-found", request.url));
  }
}

export const config = {
  matcher: ["/work/:slug*"],
};
