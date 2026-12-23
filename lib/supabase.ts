import { createClient } from "@supabase/supabase-js"

const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

/** Null until both environment variables are set, so the page can say so. */
export const supabase = url && key ? createClient(url, key) : null
