-- Store Composio-managed Outlook connections while keeping Microsoft token columns empty.
alter table public.provider_accounts
  add column if not exists composio_connected_account_id text;

alter table public.provider_accounts
  alter column access_token_encrypted drop not null,
  alter column refresh_token_encrypted drop not null;

create unique index if not exists provider_accounts_composio_id_idx
  on public.provider_accounts(composio_connected_account_id)
  where composio_connected_account_id is not null;
