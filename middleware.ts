import { NextResponse, type NextRequest } from "next/server";

// Fast first gate: no session cookie, no dashboard. The real check (is the
// session valid, is the user active, what role) happens on the server in
// requireUser(), because middleware can't reach the database.
export function middleware(req: NextRequest) {
  if (!req.cookies.get("cm_session")) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = { matcher: ["/admin/:path*", "/api/admin/:path*"] };
