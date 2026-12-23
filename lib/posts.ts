import type { SupabaseClient } from "@supabase/supabase-js"
import { profile } from "@/lib/profile"

export const MAX_LENGTH = 280
export const FEED_SIZE = 50

export type Post = {
  id: string
  author_name: string
  body: string
  photo_path: string | null
  created_at: string
}

const COLUMNS = "id, author_name, body, photo_path, created_at"

/** Postgres counts characters, JavaScript counts UTF-16 units: 😀 is 1, not 2. */
export function countCharacters(text: string) {
  return Array.from(text).length
}

export async function fetchPosts(client: SupabaseClient): Promise<Post[]> {
  const { data, error } = await client
    .from("posts")
    .select(COLUMNS)
    .order("created_at", { ascending: false })
    .limit(FEED_SIZE)
  if (error) throw error
  return data
}

export async function createPost(
  client: SupabaseClient,
  body: string,
  photoPath: string | null
): Promise<Post> {
  const { data, error } = await client
    .from("posts")
    .insert({ body, photo_path: photoPath, author_name: profile.name })
    .select(COLUMNS)
    .single()
  if (error) throw error
  return data
}

/** Adds posts to the feed once each, newest first. */
export function mergePosts(current: Post[], incoming: Post[]): Post[] {
  const byId = new Map(current.map((post) => [post.id, post]))
  for (const post of incoming) byId.set(post.id, post)
  return [...byId.values()]
    .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))
    .slice(0, FEED_SIZE)
}

export function timeAgo(iso: string, now: number) {
  const seconds = Math.max(0, Math.floor((now - Date.parse(iso)) / 1000))
  if (seconds < 60) return "just now"
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? "" : "s"} ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`
  return new Date(iso).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  })
}
