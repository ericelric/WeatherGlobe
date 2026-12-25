import { type NextRequest, NextResponse } from "next/server";
import { preferredLanguage } from "@/lib/language";

/** Shows the page in the visitor's language without changing its address. */
export function proxy(request: NextRequest) {
  const url = request.nextUrl.clone();
  const language = preferredLanguage(request.headers.get("accept-language"));
  url.pathname = `/${language}${url.pathname === "/" ? "" : url.pathname}`;
  const response = NextResponse.rewrite(url);
  // The same address has two versions, so caches must keep them apart.
  response.headers.append("Vary", "Accept-Language");
  return response;
}

export const config = { matcher: ["/", "/privacy"] };
