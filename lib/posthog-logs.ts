import { OTLPLogExporter } from "@opentelemetry/exporter-logs-otlp-http";
import { resourceFromAttributes } from "@opentelemetry/resources";
import { BatchLogRecordProcessor, LoggerProvider } from "@opentelemetry/sdk-logs";

/*
 * Server-side log export to PostHog Logs. Only records emitted through
 * posthogLogger are sent; console output is not forwarded.
 */
function createLoggerProvider(): LoggerProvider | null {
  const token = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN?.trim();
  const host = process.env.NEXT_PUBLIC_POSTHOG_HOST?.trim();

  if (!token || !host) {
    if (process.env.NODE_ENV !== "production") {
      const missing = token ? "NEXT_PUBLIC_POSTHOG_HOST" : "NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN";
      console.warn(
        `${missing} variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once ${missing} is configured`,
      );
    }
    return null;
  }

  return new LoggerProvider({
    resource: resourceFromAttributes({ "service.name": "limgrave" }),
    processors: [
      new BatchLogRecordProcessor({
        exporter: new OTLPLogExporter({
          url: `${host.replace(/\/+$/, "")}/i/v1/logs`,
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          timeoutMillis: 2000,
        }),
      }),
    ],
  });
}

const loggerProvider = createLoggerProvider();

/** Undefined when PostHog is not configured. */
export const posthogLogger = loggerProvider?.getLogger("limgrave");

/** Sends buffered records before a serverless function freezes. Never rejects. */
export async function flushPostHogLogs(): Promise<void> {
  await loggerProvider?.forceFlush().catch(() => {});
}
