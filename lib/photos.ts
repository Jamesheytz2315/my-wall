import type { SupabaseClient } from "@supabase/supabase-js"

const BUCKET = "post-photos"
export const MAX_PHOTO_BYTES = 5 * 1024 * 1024

const EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/gif": "gif",
}
export const PHOTO_TYPES = Object.keys(EXTENSIONS).join(",")

/** What is wrong with a chosen file, or null. The bucket enforces both rules too. */
export function photoProblem(file: File): string | null {
  if (!EXTENSIONS[file.type]) return "Choose a JPG, PNG or GIF photo."
  if (file.size > MAX_PHOTO_BYTES) return "Choose a photo of 5MB or less."
  return null
}

/** Stores the photo under a random name and returns that name. */
export async function uploadPhoto(client: SupabaseClient, file: File) {
  const path = `${crypto.randomUUID()}.${EXTENSIONS[file.type]}`
  const { error } = await client.storage.from(BUCKET).upload(path, file)
  if (error) throw error
  return path
}

export function photoUrl(client: SupabaseClient, path: string) {
  return client.storage.from(BUCKET).getPublicUrl(path).data.publicUrl
}
