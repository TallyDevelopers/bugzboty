-- Bunny Snatcher — run this once in the rsxluohpuzcxjaynxqzu project's SQL editor.
-- Dashboard -> SQL Editor -> New query -> paste -> Run.

create table if not exists public.snatched_messages (
  id            bigserial primary key,
  message_id    text not null unique,           -- Discord message snowflake
  author_id     text not null,                  -- Discord user id of target
  author_name   text,
  channel_id    text,
  channel_name  text,
  content       text,
  attachments   jsonb not null default '[]',    -- [{filename, storage_path, content_type, size}]
  sent_at       timestamptz,
  captured_at   timestamptz not null default now()
);

create index if not exists snatched_author_idx on public.snatched_messages (author_id);
create index if not exists snatched_sent_at_idx on public.snatched_messages (sent_at desc);

-- RLS on, no public policies: only the service_role key (bot + site server) can touch it.
alter table public.snatched_messages enable row level security;

-- Private bucket for snatched media (site serves it via short-lived signed URLs).
insert into storage.buckets (id, name, public)
values ('discord-snatched', 'discord-snatched', false)
on conflict (id) do nothing;
