-- CUPI guidelines site: comments table (Supabase / Postgres).
-- Run once in the Supabase dashboard: SQL Editor → New query → paste → Run.
create table if not exists public.comments (
  id          text primary key,
  page        text not null,              -- page file name without .html, e.g. 15-clear-space
  x           double precision,           -- pin position, 0–1 across the page (top-level comments only)
  y           double precision,           -- pin position, 0–1 down the page
  parent      text,                       -- id of the thread's first comment, for replies
  name        text not null,
  team        text not null,              -- CUPI | Toasty
  body        text not null,
  created     text not null,              -- ISO 8601, set by the site
  resolved    smallint not null default 0,
  resolved_by text,
  token       text                        -- lets the author delete their own comment; never sent to browsers
);
create index if not exists comments_page on public.comments (page);
create index if not exists comments_parent on public.comments (parent);

-- Only the site's server code (secret key) may touch this table. The public keys get nothing.
alter table public.comments enable row level security;
revoke all on public.comments from anon, authenticated;
grant select, insert, update, delete on public.comments to service_role;
