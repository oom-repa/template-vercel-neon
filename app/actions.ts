"use server";

import { revalidatePath } from "next/cache";
import { trackEvent } from "@/lib/analytics";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { notes } from "@/lib/schema";

// Ukázka zápisu: přihlášení a oprávnění se kontrolují na serveru.
export async function addNote(formData: FormData) {
  const user = await requireUser();
  await db().insert(notes).values({ userId: user.id, text: String(formData.get("text")) });
  await trackEvent("hlavni-akce", user); // hlavní akce appky – v appce přesuňte na její hlavní akci
  revalidatePath("/");
}
