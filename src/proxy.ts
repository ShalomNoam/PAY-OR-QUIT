import { NextResponse, type NextRequest } from "next/server";
/** The root layout cannot read search params, so the language is passed to it as a header. */
export function proxy(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("lang");
  const c = req.cookies.get("lang")?.value;
  const lang = q === "he" || q === "en" ? q : c === "he" ? "he" : "en";
  const headers = new Headers(req.headers);
  headers.set("x-lang", lang);
  return NextResponse.next({ request: { headers } });
}
export const config = { matcher: ["/((?!api|_next|favicon.ico|icon.svg).*)"] };
