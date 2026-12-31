create extension if not exists pgcrypto;

create table if not exists public.gift_boxes (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  receipt_no text not null,
  occasion text not null default 'nye',
  to_name text not null,
  from_name text not null default '',
  paper_style text not null default 'cream',
  tape_style text not null default 'rosewood',
  wax_seal text not null default '2027',
  lock_mode text not null default 'passkey',
  passkey_hash text,
  passkey_hint text not null default '',
  creator_token_hash text not null,
  lifecycle_mode text not null default 'keepsake',
  unlock_at timestamptz,
  allow_early_with_key boolean not null default false,
  status text not null default 'sealed',
  first_opened_at timestamptz,
  burn_expires_at timestamptz,
  open_count integer not null default 0,
  payload jsonb not null,
  item_count integer not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz
);

create index if not exists idx_gift_boxes_slug on public.gift_boxes(slug);
create index if not exists idx_gift_boxes_burn on public.gift_boxes(status, burn_expires_at);

create table if not exists public.box_media_assets (
  id uuid primary key default gen_random_uuid(),
  box_id uuid not null references public.gift_boxes(id) on delete cascade,
  storage_path text not null,
  mime_type text not null,
  size_bytes integer not null,
  kind text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.box_unlock_attempts (
  id bigserial primary key,
  slug text not null,
  ip_hash text not null,
  attempted_at timestamptz not null default now(),
  success boolean not null default false
);

create index if not exists idx_unlock_attempts_lookup
  on public.box_unlock_attempts(slug, ip_hash, attempted_at desc);

alter table public.gift_boxes enable row level security;
alter table public.box_media_assets enable row level security;
alter table public.box_unlock_attempts enable row level security;

insert into storage.buckets (id, name, public, file_size_limit)
values ('box-media', 'box-media', false, 4194304)
on conflict (id) do nothing;
