-- Vequeail provider mailbox accounts
-- Run this in Supabase Dashboard > SQL Editor.
-- OAuth tokens are only read/written by the server using the server-side secret key.

create table if not exists public.provider_accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  provider text not null check (provider in ('google', 'microsoft')),
  provider_account_id text not null,
  email text not null,
  display_name text,
  access_token_encrypted text not null,
  refresh_token_encrypted text not null,
  expires_at timestamptz,
  scope text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, provider, provider_account_id)
);

create index if not exists provider_accounts_user_id_idx
  on public.provider_accounts(user_id);

alter table public.provider_accounts enable row level security;

-- Intentionally do not add client policies. The browser cannot read mailbox
-- tokens or provider account records directly. The Node server verifies the
-- user's Supabase JWT and accesses this table with the server-only secret key.
