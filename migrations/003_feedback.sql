-- Zpětná vazba z appky (components/feedback.tsx + lib/feedback.ts, společná část šablony).
-- S FEEDBACK_GITHUB_TOKEN jde kopie i jako issue do soukromého repa se zpětnou vazbou.
CREATE TABLE feedback (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  kind text NOT NULL,              -- chyba | napad | dojem | otazka
  question text,                   -- u odpovědi na otázku její znění
  rating text,                     -- palec: nahoru | dolu (jen u otázky)
  message text,
  who text,                        -- nepovinné „Kdo jste“ (demo účet bývá sdílený)
  od text,                         -- osobní odkaz ?od=jmeno (cookie)
  page_url text,
  app_version text,                -- commit
  account text,                    -- e-mail přihlášeného
  role text,                       -- nepřihlášený | přihlášený | admin
  user_agent text,
  viewport text,
  last_error text,                 -- poslední chyba z konzole prohlížeče
  github_issue_url text
);

CREATE INDEX feedback_created_at_idx ON feedback (created_at DESC);
