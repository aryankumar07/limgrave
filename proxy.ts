import { NextResponse, type NextRequest } from "next/server";
import { isKnownProjectPath } from "@/lib/projects";

/*
 * With Cache Components a not-found streamed from the page keeps HTTP 200 (plus a
 * noindex tag). Checking the slug here, before streaming starts, gives a real 404
 * by rewriting to a path no route matches.
 */
export function proxy(request: NextRequest) {
  if (!isKnownProjectPath(request.nextUrl.pathname)) {
    return NextResponse.rewrite(new URL("/__not-found", request.url));
  }
}

export const config = {
  matcher: ["/project/:slug*", "/work/:slug*"],
};
