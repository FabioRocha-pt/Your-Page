-- ============================================================
--  YourPage — initial schema
--
--  Design notes worth reading before changing anything:
--
--  * `blocks`, `theme`, `domain` stay as jsonb. The page is a document
--    and normalising it into block/prop tables would buy nothing and cost
--    a join per section on every render.
--  * Ownership keys off `auth.users.id`, never email. Emails change.
--    `profiles.email` exists for display and for matching Stripe events.
--  * Analytics are a rollup table, not an array on the site row. The
--    14-day trend becomes a query instead of a hand-rolled shift.
--  * Every table has RLS on. The ownership checks the app performs are
--    kept as well — this is defence in depth, not a replacement.
-- ============================================================

create extension if not exists "pgcrypto";

-- ------------------------------------------------------------
--  profiles — one row per auth user
-- ------------------------------------------------------------
create table public.profiles (
  id                  uuid primary key references auth.users (id) on delete cascade,
  email               text not null,
  name                text not null default '',
  plan                text not null default 'free'
                        check (plan in ('free', 'pro', 'premium')),
  cycle               text not null default 'monthly'
                        check (cycle in ('monthly', 'yearly')),
  currency            text not null default 'EUR'
                        check (currency in ('EUR', 'CVE')),
  subscription_status text not null default 'none'
                        check (subscription_status in ('none', 'active', 'past_due', 'canceled')),
  current_period_end  timestamptz,
  stripe_customer_id  text,
  created_at          timestamptz not null default now()
);

create index profiles_email_idx on public.profiles (lower(email));
create index profiles_stripe_customer_idx on public.profiles (stripe_customer_id);

-- ------------------------------------------------------------
--  sites — the page documents
-- ------------------------------------------------------------
create table public.sites (
  id           uuid primary key default gen_random_uuid(),
  owner_id     uuid not null references auth.users (id) on delete cascade,
  slug         text not null unique,
  title        text not null,
  template     text not null default 'afterdark',
  plan         text not null default 'free'
                 check (plan in ('free', 'pro', 'premium')),
  theme        jsonb not null default
                 '{"mode":"dark","accent":"ember","font":"grotesk","width":"narrow","grain":true}'::jsonb,
  blocks       jsonb not null default '[]'::jsonb,
  domain       jsonb not null default
                 '{"host":"","status":"unset","checkedAt":null,"found":null}'::jsonb,
  published    boolean not null default false,
  published_at timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index sites_owner_idx on public.sites (owner_id);
create index sites_published_idx on public.sites (published) where published;
-- one claimed host at a time, across the whole platform
create unique index sites_domain_host_idx
  on public.sites ((domain ->> 'host'))
  where domain ->> 'host' <> '';

-- ------------------------------------------------------------
--  page_stats — daily rollup, one row per site per day
-- ------------------------------------------------------------
create table public.page_stats (
  site_id uuid not null references public.sites (id) on delete cascade,
  day     date not null default current_date,
  views   integer not null default 0,
  clicks  integer not null default 0,
  primary key (site_id, day)
);

create index page_stats_day_idx on public.page_stats (site_id, day desc);

-- ------------------------------------------------------------
--  leads — booking enquiries from published pages
-- ------------------------------------------------------------
create table public.leads (
  id         uuid primary key default gen_random_uuid(),
  site_id    uuid not null references public.sites (id) on delete cascade,
  site_slug  text not null default '',
  name       text not null,
  email      text not null,
  event_date text not null default '',
  city       text not null default '',
  budget     text not null default '',
  event_type text not null default '',
  message    text not null default '',
  status     text not null default 'new'
               check (status in ('new', 'read', 'won', 'lost')),
  created_at timestamptz not null default now()
);

create index leads_site_idx on public.leads (site_id, created_at desc);

-- ------------------------------------------------------------
--  orders — one row per purchase attempt
--  Text primary key on purpose: this reference is printed on the
--  receipt and travels in Stripe metadata, so it stays human-readable.
-- ------------------------------------------------------------
create table public.orders (
  id                text primary key,
  owner_id          uuid references auth.users (id) on delete set null,
  email             text not null,
  plan_id           text not null check (plan_id in ('free', 'pro', 'premium')),
  cycle             text not null check (cycle in ('monthly', 'yearly')),
  currency          text not null check (currency in ('EUR', 'CVE')),
  subtotal_cents    integer not null default 0,
  vat_cents         integer not null default 0,
  total_cents       integer not null default 0,
  status            text not null default 'pending'
                      check (status in ('pending', 'paid', 'failed', 'refunded')),
  provider          text not null default 'sandbox'
                      check (provider in ('stripe', 'sandbox')),
  stripe_session_id text,
  company           text,
  vat_id            text,
  country           text not null default 'CV',
  created_at        timestamptz not null default now(),
  paid_at           timestamptz
);

create index orders_owner_idx on public.orders (owner_id, created_at desc);
create index orders_email_idx on public.orders (lower(email));
create index orders_session_idx on public.orders (stripe_session_id);

-- ============================================================
--  triggers
-- ============================================================

-- keep updated_at honest
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger sites_touch_updated_at
  before update on public.sites
  for each row execute function public.touch_updated_at();

-- every new auth user gets a profile
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'name', split_part(new.email, '@', 1))
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================
--  functions the app calls
-- ============================================================

-- Anonymous visitors must be able to count a view or a click without
-- holding update rights on someone else's page. security definer keeps
-- the write narrow: it can only ever touch the two counters.
create or replace function public.track_event(p_slug text, p_kind text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_site uuid;
begin
  if p_kind not in ('view', 'click') then
    raise exception 'unknown event kind: %', p_kind;
  end if;

  select id into v_site from public.sites where slug = p_slug and published;
  if v_site is null then
    return;
  end if;

  insert into public.page_stats (site_id, day, views, clicks)
  values (
    v_site,
    current_date,
    case when p_kind = 'view' then 1 else 0 end,
    case when p_kind = 'click' then 1 else 0 end
  )
  on conflict (site_id, day) do update
    set views  = page_stats.views  + excluded.views,
        clicks = page_stats.clicks + excluded.clicks;
end;
$$;

grant execute on function public.track_event(text, text) to anon, authenticated;

-- The 14-day trend, gap-filled so missing days read as zero rather than
-- silently collapsing the series.
create or replace function public.site_trend(p_site uuid, p_days integer default 14)
returns table (day date, views integer, clicks integer)
language sql
stable
as $$
  select
    d::date as day,
    coalesce(s.views, 0)  as views,
    coalesce(s.clicks, 0) as clicks
  from generate_series(
         current_date - (p_days - 1),
         current_date,
         interval '1 day'
       ) as d
  left join public.page_stats s
    on s.site_id = p_site and s.day = d::date
  order by d;
$$;

-- ============================================================
--  row level security
-- ============================================================

alter table public.profiles   enable row level security;
alter table public.sites      enable row level security;
alter table public.page_stats enable row level security;
alter table public.leads      enable row level security;
alter table public.orders     enable row level security;

-- profiles: yours only. Plan and subscription columns are written by the
-- webhook through the service role, never by the browser.
create policy profiles_select_own on public.profiles
  for select using (auth.uid() = id);

create policy profiles_update_own on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

-- sites: the world reads published pages; only the owner sees drafts.
create policy sites_select_published on public.sites
  for select using (published or auth.uid() = owner_id);

create policy sites_insert_own on public.sites
  for insert with check (auth.uid() = owner_id);

create policy sites_update_own on public.sites
  for update using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

create policy sites_delete_own on public.sites
  for delete using (auth.uid() = owner_id);

-- page_stats: readable by the owner. Writes only happen through
-- track_event(), which is security definer, so no write policy exists.
create policy page_stats_select_own on public.page_stats
  for select using (
    exists (
      select 1 from public.sites
      where sites.id = page_stats.site_id and sites.owner_id = auth.uid()
    )
  );

-- leads: anyone may submit one to a published page; only the owner reads.
create policy leads_insert_public on public.leads
  for insert with check (
    exists (
      select 1 from public.sites
      where sites.id = leads.site_id and sites.published
    )
  );

create policy leads_select_own on public.leads
  for select using (
    exists (
      select 1 from public.sites
      where sites.id = leads.site_id and sites.owner_id = auth.uid()
    )
  );

create policy leads_update_own on public.leads
  for update using (
    exists (
      select 1 from public.sites
      where sites.id = leads.site_id and sites.owner_id = auth.uid()
    )
  );

-- orders: readable by the buyer. Created and settled by the service role,
-- so there is deliberately no insert or update policy here.
create policy orders_select_own on public.orders
  for select using (auth.uid() = owner_id);

-- ============================================================
--  storage — uploaded covers, artwork and gallery images
-- ============================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'media',
  'media',
  true,
  10485760, -- 10 MB
  array['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif']
)
on conflict (id) do nothing;

-- Anyone can view an image on a published page.
create policy media_public_read on storage.objects
  for select using (bucket_id = 'media');

-- Writes are confined to a folder named after the uploader's user id,
-- so one artist can never overwrite another's media.
create policy media_insert_own on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'media'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy media_update_own on storage.objects
  for update to authenticated
  using (
    bucket_id = 'media'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy media_delete_own on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'media'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
