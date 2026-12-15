import { isEmailAllowed } from "@/lib/allowed-emails";
import { auth } from "@/lib/auth";
import { isDemoEmail, resolveDemoLogin } from "@/lib/demo-accounts";
import { ensureDemoAccountOnce } from "@/lib/demo-ensure";
import { demoPassword } from "@/lib/demo-provision";

type Context = { params: Promise<{ path: string[] }> };

export function GET(request: Request, context: Context) {
  return auth().handler().GET(request, context);
}

export async function POST(request: Request, context: Context) {
  const { path } = await context.params;
  const route = path.join("/");

  // Registrace jen pro e-maily z env ALLOWED_EMAILS; přihlášení existujících účtů beze změny.
  if (route.endsWith("sign-up/email")) {
    const body = await request.clone().json().catch(() => ({}));
    if (!isEmailAllowed(String(body.email ?? ""), process.env.ALLOWED_EMAILS)) {
      return Response.json({ message: "Registrace je jen pro pozvané" }, { status: 403 });
    }
  }

  // Demo jméno + heslo „demo“ → technický e-mail a skutečné heslo demo účtů (lib/demo-accounts.ts).
  // Chybějící demo účet se tu založí i s ukázkovými daty (lib/demo-ensure.ts).
  if (route.endsWith("sign-in/email")) {
    const body = await request.clone().json().catch(() => ({}));
    const login = resolveDemoLogin(String(body.email ?? ""), String(body.password ?? ""), demoPassword());
    if (login.demo) {
      await ensureDemoAccountOnce(login.demo, login.password);
      return auth().handler().POST(withJsonBody(request, { ...body, email: login.email, password: login.password }), context);
    }
  }

  // Demo účty mají technické e-maily, obnova hesla na ně nemá smysl (odpověď stejná jako u neznámého e-mailu).
  if (route.endsWith("request-password-reset")) {
    const body = await request.clone().json().catch(() => ({}));
    if (isDemoEmail(String(body.email ?? ""))) return Response.json({ status: true });
  }

  return auth().handler().POST(request, context);
}

/** Kopie požadavku s jiným JSON tělem (tělo originálu jde přečíst jen jednou). */
function withJsonBody(original: Request, body: unknown): Request {
  const headers = new Headers(original.headers);
  headers.delete("content-length");
  return new Request(original.url, { method: "POST", headers, body: JSON.stringify(body) });
}
