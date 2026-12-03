-- ============================================================
-- Voice.ai (TechCare Service Desk) — Supabase PostgreSQL Schema
-- Paste and run in Supabase Dashboard -> SQL Editor
-- ============================================================

create extension if not exists "pgcrypto";

-- 1. User Profiles & Subscription Plan
create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  password_hash text,
  name text not null default 'Mukund Kumar',
  bio text not null default 'Product Builder & AI Enthusiast',
  avatar_url text not null default '',
  plan text not null default 'free' check (plan in ('free', 'pro')),
  subscription_status text not null default 'active',
  valid_until text not null default 'Jan 02, 2027',
  voice_minutes_used integer not null default 0,
  storage_used_gb numeric(6, 2) not null default 0.1,
  connected_accounts jsonb not null default '{"google": false, "github": false}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Custom AI Agents
create table if not exists public.ai_agents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  personality text not null default 'Friendly & Helpful',
  language text not null default 'English (US)',
  instructions text not null,
  voice_style text not null default 'Crystal Clear',
  avatar_variant text not null default 'nova',
  created_at timestamptz not null default now()
);

-- 3. Conversations & Messages
create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  agent_id uuid references public.ai_agents(id) on delete set null,
  title text not null,
  duration_sec integer not null default 12,
  language text not null default 'English (US)',
  created_at timestamptz not null default now()
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender text not null check (sender in ('user', 'ai')),
  text text not null,
  created_at timestamptz not null default now()
);

-- 4. User Settings
create table if not exists public.user_settings (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  mic_device text not null default 'Studio USB Microphone (Default)',
  speaker_device text not null default 'Realtek High Definition Audio',
  default_language text not null default 'English (India / US)',
  speech_rate numeric(3, 1) not null default 1.0,
  wake_word boolean not null default true,
  auto_save_transcripts boolean not null default true,
  noise_suppression boolean not null default true,
  desktop_notifications boolean not null default false,
  usage_telemetry boolean not null default false,
  theme text not null default 'midnight-neon',
  preferred_voice text not null default '',
  updated_at timestamptz not null default now()
);

-- 4b. Voice Recordings (Audio Clips Stored per User / Conversation)
create table if not exists public.voice_recordings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  conversation_id uuid references public.conversations(id) on delete set null,
  title text not null,
  audio_data_url text not null,
  duration_sec integer not null default 3,
  created_at timestamptz not null default now()
);

-- 5. Billing Orders & Subscriptions
create table if not exists public.billing_orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  provider text not null default 'razorpay',
  order_id text unique not null,
  payment_id text,
  plan text not null default 'pro',
  billing_cycle text not null default 'yearly',
  amount_inr integer not null,
  status text not null default 'created' check (status in ('created', 'paid', 'failed')),
  created_at timestamptz not null default now()
);

-- 6. TechCare Service Desk Appointments (PS-01 Deterministic Workflows)
create table if not exists public.appointments (
  id uuid primary key default gen_random_uuid(),
  booking_code text unique not null,
  customer_name text not null,
  customer_phone text not null,
  service text not null,
  device_model text not null default 'Laptop / PC',
  slot_date text not null,
  slot_time text not null,
  status text not null default 'confirmed' check (status in ('confirmed', 'rescheduled', 'cancelled')),
  notes text default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 7. Turn Latency & Cost Observability Logs
create table if not exists public.turn_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid,
  prompt text not null,
  reply text not null,
  model text not null,
  latency_ms integer not null,
  input_tokens integer not null default 0,
  output_tokens integer not null default 0,
  tts_chars integer not null default 0,
  cost_usd numeric(10, 6) not null default 0,
  tools_used jsonb not null default '[]'::jsonb,
  resolved boolean not null default true,
  escalated boolean not null default false,
  failure_reason text,
  created_at timestamptz not null default now()
);

create index if not exists idx_agents_user on public.ai_agents(user_id);
create index if not exists idx_convs_user on public.conversations(user_id, created_at desc);
create index if not exists idx_msgs_conv on public.messages(conversation_id, created_at asc);
create index if not exists idx_orders_user on public.billing_orders(user_id);
create index if not exists idx_appt_phone on public.appointments(customer_phone, slot_date);
create index if not exists idx_turn_logs_created on public.turn_logs(created_at desc);
