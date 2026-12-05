import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { addNote } from "@/app/actions";
import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { notes } from "@/lib/schema";

export default async function Home() {
  const user = await currentUser();
  if (!user) {
    return (
      <div className="p-10 text-center">
        <Link href="/auth/sign-in" className="btn-primary">
          Přihlásit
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
