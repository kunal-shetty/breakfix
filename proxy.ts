import { NextResponse, type NextRequest } from "next/server";

// Sends phones to the mobile app: "/" → "/mobile" (splash + onboarding) and "/chat" → "/mobile/chat".
// Adding ?view=desktop to any URL sets a cookie that keeps that phone on the desktop site.

const PHONE = /Mobi|iPhone|iPod|Android.+Mobile|Windows Phone|Opera Mini/i;
const VIEW_COOKIE = "docket.view";

export function proxy(request: NextRequest) {
  const url = request.nextUrl;

  if (url.searchParams.get("view") === "desktop") {
    url.searchParams.delete("view");
    const res = NextResponse.redirect(url);
    res.cookies.set(VIEW_COOKIE, "desktop", { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
    return res;
  }

  const wantsDesktop = request.cookies.get(VIEW_COOKIE)?.value === "desktop";
  if (wantsDesktop || !PHONE.test(request.headers.get("user-agent") ?? "")) return NextResponse.next();

  const target = url.pathname === "/" ? "/mobile" : "/mobile/chat";
  const dest = new URL(target + url.search, request.url);
  return NextResponse.redirect(dest);
}

export const config = {
  matcher: ["/", "/chat"],
};
