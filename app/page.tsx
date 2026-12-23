import { Suspense } from "react"
import Image from "next/image"
import { connection } from "next/server"
import { Wall } from "@/components/wall"
import { fetchPosts, type Post } from "@/lib/posts"
import { profile } from "@/lib/profile"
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
    <div className="mx-auto max-w-5xl p-2 sm:p-3">
      <header className="rounded-md bg-primary px-3 py-2 text-xl font-bold text-primary-foreground">
        wall
      </header>

      <main className="grid gap-x-6 gap-y-5 px-1 py-4 sm:grid-cols-[220px_1fr]">
        <aside className="flex items-start gap-4 sm:block">
          <div className="w-32 shrink-0 sm:w-full">
            <Image
              src={profile.photo}
              alt={profile.name}
              width={440}
              height={440}
              sizes="(min-width: 640px) 220px, 128px"
              preload
              className="aspect-square w-full rounded-md object-cover object-top"
            />
            <h1 className="mt-3 text-lg leading-tight font-bold sm:text-xl">
              {profile.name}
            </h1>
          </div>
          <section className="min-w-0 flex-1 text-sm sm:mt-5">
            <h2 className="rounded-md border bg-muted px-3 py-1.5">
              Information
            </h2>
            <dl className="mt-1 space-y-4 rounded-md border px-3 py-3">
              <div>
                <dt className="font-bold">Networks</dt>
                <dd>{profile.network}</dd>
              </div>
              <div>
                <dt className="font-bold">Current City</dt>
                <dd>{profile.city}</dd>
              </div>
            </dl>
          </section>
        </aside>

        <div className="min-w-0">
          <Suspense
            fallback={
              <p role="status" className="text-sm text-muted-foreground">
                Loading posts...
              </p>
            }
          >
            <LoadedWall />
          </Suspense>
        </div>
      </main>
    </div>
  )
}
