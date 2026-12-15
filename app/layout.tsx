import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import Link from "next/link";
import { currentUser, isAdmin } from "@/lib/auth";
import { FeedbackButton } from "@/components/feedback";
import { SignOutButton } from "@/components/sign-out-button";
import "./globals.css";

export const metadata: Metadata = { title: "Aplikace" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser();

  return (
    <html lang="cs">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        <header className="flex items-center gap-4 border-b border-slate-200 bg-white px-6 py-3">
          <Link href="/" className="font-bold">
            Aplikace
          </Link>
          <span className="ml-auto text-sm">
            {user ? (
              <span className="flex gap-3">
                {isAdmin(user) && (
                  <Link href="/admin/statistiky" className="text-slate-600 hover:text-slate-900">
                    Statistiky
                  </Link>
                )}
                <span className="text-slate-500">{user.email}</span>
                <SignOutButton />
              </span>
            ) : (
              <Link href="/auth/sign-in">Přihlásit</Link>
            )}
          </span>
        </header>
        <main>{children}</main>
        <FeedbackButton />
        {/* Vercel Web Analytics: návštěvy bez cookies (není potřeba cookie lišta); data až po zapnutí v projektu. */}
        <Analytics />
      </body>
    </html>
  );
}
