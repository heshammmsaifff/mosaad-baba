-- Device tokens for push notifications from the mobile app (Firebase Cloud
-- Messaging covers both Android and iOS). Only the server (service role)
-- reads or writes this table, so RLS is on with no policies.
create table if not exists public.mb_push_tokens (
  token       text primary key,
  user_id     uuid references auth.users (id) on delete set null,
  platform    text not null check (platform in ('android', 'ios')),
  market      text not null default 'eg' check (market in ('eg', 'sa')),
  locale      text not null default 'ar',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists mb_push_tokens_user_idx on public.mb_push_tokens (user_id);
create index if not exists mb_push_tokens_market_idx on public.mb_push_tokens (market);

alter table public.mb_push_tokens enable row level security;
