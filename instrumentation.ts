import { SeverityNumber } from "@opentelemetry/api-logs";
import type { Instrumentation } from "next";
import { flushPostHogLogs, posthogLogger } from "@/lib/posthog-logs";
import { getPostHogClient } from "@/lib/posthog-server";

/** Next.js calls this once when a server instance starts. */
export function register() {
  posthogLogger?.emit({
    body: "Next.js server started",
    severityNumber: SeverityNumber.INFO,
    severityText: "INFO",
    attributes: { runtime: process.env.NEXT_RUNTIME ?? "unknown" },
  });
  // Not awaited, so a slow PostHog host cannot delay boot
  void flushPostHogLogs();
}

/** Next.js calls this for errors thrown while the server handles a request. */
export const onRequestError: Instrumentation.onRequestError = async (error, _request, context) => {
  posthogLogger?.emit({
    body: "Server request failed",
    severityNumber: SeverityNumber.ERROR,
    severityText: "ERROR",
    attributes: { route_path: context.routePath, route_type: context.routeType },
  });
  await Promise.all([
    getPostHogClient()
      ?.captureExceptionImmediate(error, {
        properties: { route_path: context.routePath, route_type: context.routeType },
      })
      .catch(() => {}),
    flushPostHogLogs(),
  ]);
};
