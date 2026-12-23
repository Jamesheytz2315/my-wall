import { Suspense } from "react"
import { connection } from "next/server"
import { Wall } from "@/components/wall"
import { fetchPosts, type Post } from "@/lib/posts"
import { supabase } from "@/lib/supabase"

async function loadPosts(): Promise<Post[] | null> {
  // Read the feed on every request, so a refresh always shows saved posts.
  await connection()
  if (!supabase) return null
  try {
    return await fetchPosts(supabase)
  } catch (error) {
    console.error("Could not load posts", error)
    return null
  }
}

async function LoadedWall() {
  return <Wall initialPosts={await loadPosts()} />
}

export default function Home() {
  return (
    <>
      <header className="bg-primary text-primary-foreground">
        <div className="mx-auto flex h-11 max-w-4xl items-center px-4">
          <h1 className="text-xl font-bold tracking-tight">mywall</h1>
        </div>
      </header>

      <main className="mx-auto grid max-w-4xl gap-5 bg-background px-4 py-5 sm:min-h-[calc(100vh-2.75rem)] sm:grid-cols-[180px_1fr] sm:border-x">
        <aside className="flex items-start gap-3 text-xs sm:block">
          <svg
            viewBox="0 0 180 180"
            aria-hidden="true"
            className="w-16 shrink-0 border bg-muted sm:w-full"
          >
            <circle cx="90" cy="68" r="34" fill="#a9b6d0" />
            <path d="M22 180c0-42 30-66 68-66s68 24 68 66z" fill="#a9b6d0" />
          </svg>
          <section className="flex-1 sm:mt-4">
            <h2 className="border-t border-primary/40 bg-muted px-2 py-1 font-bold text-primary">
              Information
            </h2>
            <p className="px-2 py-2 leading-relaxed">
              Everyone can read this wall and write on it. No account needed.
            </p>
          </section>
        </aside>

        <Suspense
          fallback={
            <p role="status" className="text-sm text-muted-foreground">
              Loading posts...
            </p>
          }
        >
          <LoadedWall />
        </Suspense>
      </main>
    </>
  )
}
