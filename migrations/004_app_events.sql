-- Měření používání (lib/analytics.ts, společná část šablony): registrace, spuštění dema a hlavní akce appky.
-- Jen název události, čas, interní id účtu a příznak demo účtu – žádný e-mail ani obsah.
CREATE TABLE app_events (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name text NOT NULL,
  user_id text,
  demo boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX app_events_created_at ON app_events (created_at);
