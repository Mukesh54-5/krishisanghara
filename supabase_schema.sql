-- Krishi Sangrah / Krishi Mitra PostgreSQL Schema & RLS Policies for Supabase
-- Run this in your Supabase Dashboard -> SQL Editor.

CREATE TABLE IF NOT EXISTS public.users (
  id SERIAL PRIMARY KEY,
  uid TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  mobile_number TEXT,
  password_hash TEXT,
  role TEXT NOT NULL DEFAULT 'farmer',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.farmer_profiles (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL UNIQUE REFERENCES public.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  age INTEGER,
  gender TEXT,
  state TEXT,
  district TEXT,
  village TEXT,
  farmer_category TEXT,
  land_holding_acres TEXT,
  main_crop TEXT,
  irrigation_availability TEXT,
  farming_type TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.schemes (
  id SERIAL PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  short_name TEXT NOT NULL,
  government_level TEXT NOT NULL,
  state_name TEXT NOT NULL DEFAULT 'All India',
  category TEXT NOT NULL,
  target_categories JSONB NOT NULL,
  overview TEXT NOT NULL,
  objectives JSONB NOT NULL,
  benefits TEXT NOT NULL,
  eligibility_summary TEXT NOT NULL,
  eligibility_rules JSONB NOT NULL,
  required_documents JSONB NOT NULL,
  application_procedure JSONB NOT NULL,
  official_url TEXT NOT NULL,
  logo_url TEXT,
  last_verified_date TEXT NOT NULL,
  is_popular BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.agriculture_items (
  id SERIAL PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  section TEXT NOT NULL,
  title TEXT NOT NULL,
  subtitle TEXT NOT NULL,
  summary TEXT NOT NULL,
  image_url TEXT,
  details JSONB NOT NULL,
  highlights JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.chat_conversations (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES public.users(id) ON DELETE SET NULL,
  session_key TEXT NOT NULL,
  title TEXT NOT NULL DEFAULT 'Farmer Assistant Chat',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.chat_messages (
  id SERIAL PRIMARY KEY,
  conversation_id INTEGER NOT NULL REFERENCES public.chat_conversations(id) ON DELETE CASCADE,
  role TEXT NOT NULL,
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.contact_messages (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.recently_viewed_schemes (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  scheme_id INTEGER NOT NULL REFERENCES public.schemes(id) ON DELETE CASCADE,
  viewed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DELETE FROM public.recently_viewed_schemes a
USING public.recently_viewed_schemes b
WHERE a.user_id = b.user_id
  AND a.scheme_id = b.scheme_id
  AND (a.viewed_at < b.viewed_at OR (a.viewed_at = b.viewed_at AND a.id < b.id));

CREATE UNIQUE INDEX IF NOT EXISTS recently_viewed_schemes_user_scheme_uidx
  ON public.recently_viewed_schemes (user_id, scheme_id);

CREATE TABLE IF NOT EXISTS public.verified_agri_services (
  id SERIAL PRIMARY KEY,
  category TEXT NOT NULL,
  name TEXT NOT NULL,
  address TEXT NOT NULL,
  village TEXT,
  district TEXT,
  state TEXT,
  phone TEXT,
  latitude TEXT NOT NULL,
  longitude TEXT NOT NULL,
  is_verified BOOLEAN NOT NULL DEFAULT TRUE,
  created_by_user_id INTEGER REFERENCES public.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.scheme_notifications (
  id SERIAL PRIMARY KEY,
  event_key TEXT NOT NULL UNIQUE,
  scheme_id INTEGER REFERENCES public.schemes(id) ON DELETE CASCADE,
  scheme_slug TEXT NOT NULL,
  scheme_name TEXT NOT NULL,
  event_type TEXT NOT NULL,
  announcement_date TEXT NOT NULL,
  description TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.user_notification_states (
  id SERIAL PRIMARY KEY,
  state_key TEXT NOT NULL UNIQUE,
  user_id INTEGER NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  event_key TEXT NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  is_dismissed BOOLEAN NOT NULL DEFAULT FALSE,
  read_at TIMESTAMPTZ,
  dismissed_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.push_subscriptions (
  id SERIAL PRIMARY KEY,
  endpoint TEXT NOT NULL UNIQUE,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  user_id INTEGER REFERENCES public.users(id) ON DELETE SET NULL,
  user_agent TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable Row Level Security across all tables
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.farmer_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.schemes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agriculture_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recently_viewed_schemes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.verified_agri_services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scheme_notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_notification_states ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;

-- Public read access for informational datasets
DROP POLICY IF EXISTS schemes_public_read ON public.schemes;
CREATE POLICY schemes_public_read
  ON public.schemes FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS agriculture_items_public_read ON public.agriculture_items;
CREATE POLICY agriculture_items_public_read
  ON public.agriculture_items FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS verified_agri_services_public_read ON public.verified_agri_services;
CREATE POLICY verified_agri_services_public_read
  ON public.verified_agri_services FOR SELECT
  TO anon, authenticated
  USING (is_verified = true);

-- Authenticated user-scoped RLS policies tied to Supabase Auth (auth.uid())
DROP POLICY IF EXISTS users_select_own ON public.users;
CREATE POLICY users_select_own
  ON public.users FOR SELECT
  TO authenticated
  USING (uid = auth.uid()::text);

DROP POLICY IF EXISTS users_update_own ON public.users;
CREATE POLICY users_update_own
  ON public.users FOR UPDATE
  TO authenticated
  USING (uid = auth.uid()::text)
  WITH CHECK (uid = auth.uid()::text);

DROP POLICY IF EXISTS farmer_profiles_all_own ON public.farmer_profiles;
CREATE POLICY farmer_profiles_all_own
  ON public.farmer_profiles FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.users u
      WHERE u.id = farmer_profiles.user_id AND u.uid = auth.uid()::text
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.users u
      WHERE u.id = farmer_profiles.user_id AND u.uid = auth.uid()::text
    )
  );

DROP POLICY IF EXISTS chat_conversations_all_own ON public.chat_conversations;
CREATE POLICY chat_conversations_all_own
  ON public.chat_conversations FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.users u
      WHERE u.id = chat_conversations.user_id AND u.uid = auth.uid()::text
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.users u
      WHERE u.id = chat_conversations.user_id AND u.uid = auth.uid()::text
    )
  );

DROP POLICY IF EXISTS chat_messages_all_own ON public.chat_messages;
CREATE POLICY chat_messages_all_own
  ON public.chat_messages FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.chat_conversations c
      JOIN public.users u ON u.id = c.user_id
      WHERE c.id = chat_messages.conversation_id AND u.uid = auth.uid()::text
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.chat_conversations c
      JOIN public.users u ON u.id = c.user_id
      WHERE c.id = chat_messages.conversation_id AND u.uid = auth.uid()::text
    )
  );

DROP POLICY IF EXISTS recently_viewed_schemes_all_own ON public.recently_viewed_schemes;
CREATE POLICY recently_viewed_schemes_all_own
  ON public.recently_viewed_schemes FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.users u
      WHERE u.id = recently_viewed_schemes.user_id AND u.uid = auth.uid()::text
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.users u
      WHERE u.id = recently_viewed_schemes.user_id AND u.uid = auth.uid()::text
    )
  );

DROP POLICY IF EXISTS scheme_notifications_public_read ON public.scheme_notifications;
CREATE POLICY scheme_notifications_public_read
  ON public.scheme_notifications FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS user_notification_states_all_own ON public.user_notification_states;
CREATE POLICY user_notification_states_all_own
  ON public.user_notification_states FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.users u
      WHERE u.id = user_notification_states.user_id AND u.uid = auth.uid()::text
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.users u
      WHERE u.id = user_notification_states.user_id AND u.uid = auth.uid()::text
    )
  );

DROP POLICY IF EXISTS push_subscriptions_all_own ON public.push_subscriptions;
CREATE POLICY push_subscriptions_all_own
  ON public.push_subscriptions FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.users u
      WHERE u.id = push_subscriptions.user_id AND u.uid = auth.uid()::text
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.users u
      WHERE u.id = push_subscriptions.user_id AND u.uid = auth.uid()::text
    )
  );

-- Helpful indexes for common queries
CREATE INDEX IF NOT EXISTS idx_schemes_gov_level_state ON public.schemes (government_level, state_name);
CREATE INDEX IF NOT EXISTS idx_agriculture_items_section ON public.agriculture_items (section);
CREATE INDEX IF NOT EXISTS idx_farmer_profiles_user_id ON public.farmer_profiles (user_id);
CREATE INDEX IF NOT EXISTS idx_chat_conversations_session_key ON public.chat_conversations (session_key);
CREATE INDEX IF NOT EXISTS idx_chat_messages_conversation_id ON public.chat_messages (conversation_id);
CREATE INDEX IF NOT EXISTS idx_recently_viewed_user_id ON public.recently_viewed_schemes (user_id);
CREATE INDEX IF NOT EXISTS idx_user_notification_states_user_id ON public.user_notification_states (user_id, event_key);

-- Grant schema, table, and sequence privileges for browser (anon/authenticated) and server (service_role)
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT SELECT ON public.schemes, public.agriculture_items, public.verified_agri_services, public.scheme_notifications TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.users, public.farmer_profiles, public.chat_conversations, public.chat_messages, public.recently_viewed_schemes, public.user_notification_states TO authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;

GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO service_role;

-- Reload Supabase REST (PostgREST) schema cache immediately
NOTIFY pgrst, 'reload schema';
