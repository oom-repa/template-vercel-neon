-- Ukázková tabulka šablony; v appce nahraďte vlastními tabulkami.
-- Uživatelé žijí v neon_auth (Neon Auth); tady jen jejich id jako text.
CREATE TABLE notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text NOT NULL,
  text text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
