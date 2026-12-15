import { ResetPasswordForm } from "@/components/password-reset";

// Sem vede odkaz z e-mailu: Neon Auth přidá ?token=…, u neplatného odkazu ?error=INVALID_TOKEN.
export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string; error?: string }>;
}) {
  const { token, error } = await searchParams;
  return <ResetPasswordForm token={token ?? ""} invalid={Boolean(error)} />;
}
