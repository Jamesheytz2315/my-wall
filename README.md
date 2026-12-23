# My Wall

A 2008 Facebook-style wall. Type a message, press **Share**, and it appears at the top of the feed, live, on every open page.

Built with Next.js, React 19, Supabase, Tailwind CSS and shadcn/ui.

## Features

- Posts are saved in Supabase, and the feed shows the newest 50 first
- New posts arrive without a refresh, through Supabase Realtime
- Optional photo on each post (JPG, PNG or GIF up to 5MB), stored in Supabase Storage
- 280-character limit, enforced in the page and in the database
- No login: every post carries the wall owner's name, set in [`lib/profile.ts`](lib/profile.ts)
- Loading, empty and error states, and a layout that works on phones

## Run it locally

1. Create a Supabase project and run [`supabase/schema.sql`](supabase/schema.sql) in its SQL editor. A wall created before photos existed needs [`supabase/add-photos.sql`](supabase/add-photos.sql) instead.
2. Copy `.env.example` to `.env.local` and fill in your project URL and public (anon) key.
3. Run `npm install`, then `npm run dev`, and open http://localhost:3000.

## Deploy

Import the repository on Vercel and add the same two environment variables:
`NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.

## Security

The anon key is meant to be public. Row Level Security and column grants let visitors read and add posts and photos, but not edit or delete them or set their timestamps.
