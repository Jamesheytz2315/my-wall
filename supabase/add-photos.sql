-- Adds photos to a wall created before photos existed.
-- New projects only need schema.sql, which already includes this.
begin;

alter table public.posts
  add column photo_path text
    check (photo_path ~ '^[0-9a-f-]{36}\.(jpg|png|gif)$'),
  drop constraint posts_body_check,
  add constraint posts_body_check check (
    char_length(body) <= 280
    and (char_length(btrim(body)) > 0 or photo_path is not null)
  );

grant insert (photo_path) on public.posts to anon, authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('post-photos', 'post-photos', true, 5242880,
        '{image/jpeg,image/png,image/gif}');

create policy "Anyone can add a post photo"
  on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'post-photos');

commit;
