import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { addNote } from "@/app/actions";
import { DemoButtons } from "@/components/demo-buttons";
import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { notes } from "@/lib/schema";

export default async function Home() {
  const user = await currentUser();
  if (!user) {
    return (
      // Úvodní stránka pro návštěvníka z odkazu: jedním klikem do naplněné appky, bez registrace.
      <div className="mx-auto flex max-w-sm flex-col gap-4 p-6 pt-12">
        <h1 className="text-2xl font-bold">Aplikace</h1>
        <p className="text-slate-600">Jednou větou, co appka dělá.</p>
        <DemoButtons />
        <Link href="/auth/sign-in" className="text-sm text-slate-500">
          Mám účet – přihlásit
        </Link>
      </div>
    );
  }

  const rows = await db().select().from(notes).where(eq(notes.userId, user.id)).orderBy(desc(notes.createdAt));
  return (
    <div className="mx-auto max-w-xl p-6">
      <form action={addNote} className="mb-4 flex gap-2">
        <input name="text" required placeholder="Poznámka" className="input" />
        <button className="btn-primary">Přidat</button>
      </form>
      <ul>
        {rows.map((n) => (
          <li key={n.id}>{n.text}</li>
        ))}
      </ul>
    </div>
  );
}
