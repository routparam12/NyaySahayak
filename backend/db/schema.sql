-- NyaySahayak PostgreSQL + pgvector Schema
-- Principle: Store content and anonymous analytics, NOT people's problems.

CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE IF NOT EXISTS modules (
  id TEXT PRIMARY KEY,
  title JSONB NOT NULL,
  short_description JSONB NOT NULL,
  question_tree JSONB NOT NULL,
  severity_rules JSONB NOT NULL,
  result_templates JSONB NOT NULL,
  version TEXT NOT NULL,
  reviewed_by TEXT NOT NULL,
  last_reviewed DATE NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS rules (
  id TEXT PRIMARY KEY,
  module_id TEXT NOT NULL REFERENCES modules(id) ON DELETE CASCADE,
  act TEXT NOT NULL,
  section TEXT NOT NULL,
  legacy_section TEXT,
  title JSONB NOT NULL,
  summary JSONB NOT NULL,
  fine_range_inr TEXT,
  deadline_days INT,
  state_specific JSONB,
  verified BOOLEAN NOT NULL DEFAULT FALSE,
  source_url TEXT NOT NULL,
  last_checked DATE NOT NULL
);

CREATE TABLE IF NOT EXISTS templates (
  id TEXT PRIMARY KEY,
  name JSONB NOT NULL,
  tier TEXT NOT NULL CHECK (tier IN ('SELF-SERVE', 'ADVOCATE REVIEW RECOMMENDED', 'ADVOCATE REQUIRED')),
  field_schema JSONB NOT NULL,
  body_template TEXT NOT NULL,
  what_this_does JSONB NOT NULL,
  what_you_must_still_do JSONB NOT NULL,
  version TEXT NOT NULL,
  reviewed_by TEXT NOT NULL,
  last_reviewed DATE NOT NULL
);

CREATE TABLE IF NOT EXISTS helplines_links (
  id TEXT PRIMARY KEY,
  name JSONB NOT NULL,
  number_or_url TEXT NOT NULL,
  category TEXT NOT NULL,
  last_checked DATE NOT NULL
);

-- Anonymous analytics only (no free text, no personal identifiers)
CREATE TABLE IF NOT EXISTS analytics_events (
  id BIGSERIAL PRIMARY KEY,
  module_id TEXT NOT NULL,
  step_reached INT,
  severity_bucket TEXT CHECK (severity_bucket IN ('GREEN', 'AMBER', 'RED')),
  doc_type_downloaded TEXT,
  language TEXT NOT NULL DEFAULT 'en',
  state_code TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS something_else_log (
  id BIGSERIAL PRIMARY KEY,
  category TEXT NOT NULL,
  cleaned_description TEXT NOT NULL, -- PII masked before insert
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS feedback (
  id BIGSERIAL PRIMARY KEY,
  module_id TEXT NOT NULL,
  step INT,
  reason TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Only stored when the user explicitly consents to a lawyer callback
CREATE TABLE IF NOT EXISTS handoff_requests (
  id BIGSERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  city TEXT NOT NULL,
  brief_masked TEXT,
  consent_given BOOLEAN NOT NULL DEFAULT TRUE,
  auto_delete_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Anonymous AI Proctor telemetry (no user text)
CREATE TABLE IF NOT EXISTS proctor_logs (
  id BIGSERIAL PRIMARY KEY,
  event_type TEXT NOT NULL CHECK (event_type IN ('block', 'fix')),
  rule_id TEXT NOT NULL,
  module_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- VectorDB Collections (pgvector) for statutory & procedure grounding
-- Legal facts live in the `rules` table above; embeddings support retrieval & Hinglish matching.
CREATE TABLE IF NOT EXISTS vector_chunks (
  id BIGSERIAL PRIMARY KEY,
  collection TEXT NOT NULL CHECK (collection IN ('statutes', 'procedures', 'faqs', 'module_intents', 'templates_guidance')),
  chunk_key TEXT NOT NULL,
  content TEXT NOT NULL,
  act TEXT,
  section TEXT,
  effective_date DATE,
  state_code TEXT,
  module_id TEXT,
  language TEXT DEFAULT 'en',
  source_url TEXT,
  last_checked DATE,
  embedding vector(768)
);

CREATE INDEX IF NOT EXISTS idx_vector_chunks_collection ON vector_chunks (collection, module_id, state_code);
CREATE INDEX IF NOT EXISTS idx_rules_module ON rules (module_id);
