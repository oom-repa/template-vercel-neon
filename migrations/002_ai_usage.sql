-- Denní počítadlo volání AI (lib/ai-limit.ts). Den podle Europe/Prague.
-- Volitelný vzor šablony: appka bez AI může tabulku i lib/ai-limit.ts smazat.
CREATE TABLE ai_usage (
  user_id text NOT NULL,
  day date NOT NULL,
  count integer NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, day)
);
