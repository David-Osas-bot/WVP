-- Workforce Verification Platform — initial schema
-- Run in the Supabase SQL editor (or `supabase db push`).
--
-- Access model: the browser only uses Supabase for authentication. ALL data access
-- goes through the Node API using the service-role key. RLS is enabled on every table
-- with NO policies, so anon/authenticated keys can read nothing directly.

create extension if not exists pgcrypto;

-- ───────── Enums ─────────
create type org_type as enum ('business', 'household', 'agency');
create type org_status as enum ('pending', 'approved', 'suspended');
create type member_role as enum ('owner', 'admin', 'member');
create type check_type as enum ('identity', 'employment', 'reference');
create type check_status as enum (
  'pending', 'in_progress', 'verified', 'unable_to_verify', 'disputed', 'corrected'
);
create type request_status as enum ('in_progress', 'completed', 'cancelled');
create type consent_basis as enum ('candidate_consent', 'other_lawful_basis');
create type reference_status as enum ('pending', 'responded', 'expired');
create type dispute_kind as enum ('access', 'correction', 'dispute');
create type dispute_status as enum ('open', 'under_review', 'resolved', 'rejected');

-- ───────── Organisations & membership ─────────
create table organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  type org_type not null,
  status org_status not null default 'pending',   -- business verification gate
  rc_number text,                                  -- CAC registration number (optional for households)
  contact_email text not null,
  contact_phone text,
  created_by uuid not null references auth.users (id),
  created_at timestamptz not null default now()
);

create table org_members (
  org_id uuid not null references organizations (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role member_role not null default 'member',
  created_at timestamptz not null default now(),
  primary key (org_id, user_id)
);
create index on org_members (user_id);

-- Platform staff (our own reviewers/admins)
create table platform_admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

-- ───────── Verification requests ─────────
create table verification_requests (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations (id),
  created_by uuid not null references auth.users (id),
  reference_code text not null unique,             -- shown to the candidate so they can access/dispute
  candidate_full_name text not null,
  candidate_other_names text[] not null default '{}',
  candidate_phone text,
  candidate_email text,
  role_title text not null,
  purpose text not null,                           -- e.g. 'domestic_staff', 'employment'
  consent_basis consent_basis not null,
  notice_given_at timestamptz not null,            -- candidate was told about the check
  status request_status not null default 'in_progress',
  created_at timestamptz not null default now()
);
create index on verification_requests (org_id, created_at desc);

-- One row per check run on a candidate. 'details' holds method/provider info.
create table verification_checks (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references verification_requests (id) on delete cascade,
  type check_type not null,
  status check_status not null default 'pending',
  source text,                                     -- what was actually searched / who confirmed
  summary text,                                    -- plain-language result shown in the report
  details jsonb not null default '{}'::jsonb,
  checked_at timestamptz,
  reviewed_by uuid references auth.users (id),     -- human reviewer (required before any adverse outcome)
  created_at timestamptz not null default now(),
  unique (request_id, type)
);

-- Reference / employment confirmation requests sent to previous employers.
-- Only a SHA-256 hash of the link token is stored.
create table reference_requests (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references verification_requests (id) on delete cascade,
  referee_name text not null,
  referee_company text not null,
  referee_email text,
  claimed_role text,
  claimed_start date,
  claimed_end date,
  token_hash text not null unique,
  status reference_status not null default 'pending',
  expires_at timestamptz not null default (now() + interval '14 days'),
  -- referee's response
  employment_confirmed boolean,
  confirmed_role text,
  confirmed_start date,
  confirmed_end date,
  comments text,
  responded_at timestamptz,
  created_at timestamptz not null default now()
);
create index on reference_requests (request_id);

-- ───────── Candidate rights: access / correction / dispute ─────────
create table disputes (
  id uuid primary key default gen_random_uuid(),
  request_id uuid references verification_requests (id),
  reference_code text not null,
  requester_name text not null,
  requester_contact text not null,                 -- phone or email to reply to
  kind dispute_kind not null,
  message text not null,
  status dispute_status not null default 'open',
  resolution_note text,
  resolved_by uuid references auth.users (id),
  resolved_at timestamptz,
  created_at timestamptz not null default now()
);
create index on disputes (status, created_at desc);

-- ───────── Audit log (append-only) ─────────
create table audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid,                                   -- null for public/anonymous actions
  org_id uuid,
  action text not null,                            -- e.g. 'verification.created', 'report.viewed'
  entity_type text not null,
  entity_id text,
  metadata jsonb not null default '{}'::jsonb,
  ip text,
  created_at timestamptz not null default now()
);
create index on audit_logs (org_id, created_at desc);
create index on audit_logs (entity_type, entity_id);

create or replace function audit_logs_immutable() returns trigger as $$
begin
  raise exception 'audit_logs is append-only';
end;
$$ language plpgsql;

create trigger audit_logs_no_update before update or delete on audit_logs
  for each row execute function audit_logs_immutable();

-- ───────── Row Level Security: deny by default ─────────
alter table organizations enable row level security;
alter table org_members enable row level security;
alter table platform_admins enable row level security;
alter table verification_requests enable row level security;
alter table verification_checks enable row level security;
alter table reference_requests enable row level security;
alter table disputes enable row level security;
alter table audit_logs enable row level security;

-- To make yourself a platform admin (run once, with your own auth user id):
--   insert into platform_admins (user_id) values ('<your-auth-user-uuid>');
