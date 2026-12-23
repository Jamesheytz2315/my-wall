-- Run once in the Supabase SQL editor.

create table public.posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid,
  author_name text not null default 'Guest'
    check (char_length(btrim(author_name)) between 1 and 40),
  body text not null,
  photo_path text
    check (photo_path ~ '^[0-9a-f-]{36}\.(jpg|png|gif)$'),
  created_at timestamptz not null default now(),
  -- A post needs text, a photo, or both.
  constraint posts_body_check check (
    char_length(body) <= 280
    and (char_length(btrim(body)) > 0 or photo_path is not null)
  )
);

create index posts_created_at_idx on public.posts (created_at desc);

-- There is no login, so visitors use the public "anon" key.
-- They may read every post and add new ones, but never edit or delete,
-- and they cannot choose a post's id or timestamp.
alter table public.posts enable row level security;

revoke all on public.posts from anon, authenticated;
grant select on public.posts to anon, authenticated;
grant insert (author_name, body, photo_path) on public.posts to anon, authenticated;

create policy "Anyone can read posts"
  on public.posts for select to anon, authenticated using (true);

create policy "Anyone can add a post"
  on public.posts for insert to anon, authenticated with check (true);

-- Photos: anyone can view and add them, nobody can replace or delete them.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('post-photos', 'post-photos', true, 5242880,
        '{image/jpeg,image/png,image/gif}');

create policy "Anyone can add a post photo"
  on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'post-photos');

-- Send new posts to open pages.
alter publication supabase_realtime add table public.posts;
