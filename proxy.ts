import type { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { OD_COOKIE, odFromParams } from "@/lib/feedback-format";

// Bez přihlášení: úvodní stránka, health a webhook Neon Auth, ověřený podpisem (přihlašovací stránky a /api/auth jsou veřejné samy).
// Osobní odkaz ?od=jmeno se uloží do cookie (90 dní) a přidá se ke zpětné vazbě toho člověka.
export default async function proxy(request: NextRequest) {
  const response = await auth().middleware({
    loginUrl: "/auth/sign-in",
    publicRoutes: ["/", "/api/health", "/api/neon-auth-webhook"],
  })(request);

  const od = odFromParams(request.nextUrl.searchParams);
  if (od) response.cookies.set(OD_COOKIE, od, { maxAge: 60 * 60 * 24 * 90, sameSite: "lax", path: "/" });
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|gif|svg|webp|ico|txt)$).*)"],
};
