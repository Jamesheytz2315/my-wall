"use client"

import {
  useCallback,
  useEffect,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react"
import { ImageIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { PHOTO_TYPES, photoProblem, photoUrl, uploadPhoto } from "@/lib/photos"
import {
  MAX_LENGTH,
  countCharacters,
  createPost,
  fetchPosts,
  mergePosts,
  timeAgo,
  type Post,
} from "@/lib/posts"
import { supabase } from "@/lib/supabase"
import { cn } from "@/lib/utils"

/** `initialPosts` is null when the server could not load the feed. */
export function Wall({ initialPosts }: { initialPosts: Post[] | null }) {
  const [posts, setPosts] = useState(initialPosts ?? [])
  const [loadFailed, setLoadFailed] = useState(initialPosts === null)
  const [now, setNow] = useState<number | null>(null)

  const refresh = useCallback(async () => {
    if (!supabase) return
    try {
      const latest = await fetchPosts(supabase)
      setPosts((current) => mergePosts(current, latest))
      setLoadFailed(false)
    } catch (error) {
      console.error("Could not load posts", error)
      setLoadFailed(true)
    }
  }, [])

  useEffect(() => {
    const client = supabase
    if (!client) return
    const channel = client
      .channel("posts")
      .on<Post>(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "posts" },
        ({ new: post }) => setPosts((current) => mergePosts(current, [post]))
      )
      .subscribe((status) => {
        // Also runs after a reconnect, so posts made while offline show up.
        if (status === "SUBSCRIBED") void refresh()
      })
    return () => {
      void client.removeChannel(channel)
    }
  }, [refresh])

  // Times depend on the visitor's clock, so they are added in the browser.
  useEffect(() => {
    const tick = () => setNow(Date.now())
    const first = setTimeout(tick, 0)
    const timer = setInterval(tick, 30_000)
    return () => {
      clearTimeout(first)
      clearInterval(timer)
    }
  }, [])

  if (!supabase) {
    return (
      <p role="alert" className="text-sm">
        The wall isn&apos;t connected to its database yet. Set
        NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY, then
        redeploy.
      </p>
    )
  }

  return (
    <>
      <Composer
        onPosted={(post) => {
          setNow(Date.now())
          setPosts((current) => mergePosts(current, [post]))
        }}
      />

      {loadFailed && (
        <p role="alert" className="mt-4 text-sm text-destructive">
          Posts couldn&apos;t be loaded.{" "}
          <button type="button" className="underline" onClick={refresh}>
            Try again
          </button>
        </p>
      )}

      {posts.length === 0 && !loadFailed && (
        <p className="py-8 text-center text-sm text-muted-foreground">
          Nothing here yet. Write the first post.
        </p>
      )}

      <ul aria-live="polite">
        {posts.map((post) => (
          <li key={post.id} className="border-b py-3 motion-safe:animate-post-in">
            <div className="flex items-baseline justify-between gap-3">
              <p className="min-w-0 font-bold wrap-anywhere">
                {post.author_name}
              </p>
              <time
                dateTime={post.created_at}
                className="shrink-0 text-xs text-muted-foreground"
              >
                {now !== null && timeAgo(post.created_at, now)}
              </time>
            </div>
            {post.body && (
              <p className="mt-0.5 leading-relaxed wrap-anywhere whitespace-pre-wrap">
                {post.body}
              </p>
            )}
            {post.photo_path && supabase && (
              // The size is unknown and GIFs must keep moving, so no next/image.
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={photoUrl(supabase, post.photo_path)}
                alt={`Photo shared by ${post.author_name}`}
                className="mt-2 max-h-96 max-w-full rounded-md sm:max-w-80"
              />
            )}
          </li>
        ))}
      </ul>
    </>
  )
}

function Composer({ onPosted }: { onPosted: (post: Post) => void }) {
  const [message, setMessage] = useState("")
  const [photo, setPhoto] = useState<{ file: File; preview: string } | null>(
    null
  )
  const [photoError, setPhotoError] = useState<string | null>(null)
  const [sharing, setSharing] = useState(false)
  const [failed, setFailed] = useState(false)

  const remaining = MAX_LENGTH - countCharacters(message)
  const canShare =
    (message.trim() !== "" || photo !== null) && remaining >= 0 && !sharing

  function removePhoto() {
    if (photo) URL.revokeObjectURL(photo.preview)
    setPhoto(null)
  }

  function handlePhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    // Cleared so that choosing the same file again still counts as a change.
    event.target.value = ""
    if (!file) return
    const problem = photoProblem(file)
    setPhotoError(problem)
    if (problem) return
    removePhoto()
    setPhoto({ file, preview: URL.createObjectURL(file) })
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (!supabase || !canShare) return
    setSharing(true)
    setFailed(false)
    try {
      const path = photo ? await uploadPhoto(supabase, photo.file) : null
      onPosted(await createPost(supabase, message.trim() ? message : "", path))
      setMessage("")
      removePhoto()
    } catch (error) {
      console.error("Could not share the post", error)
      setFailed(true)
    } finally {
      setSharing(false)
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <label htmlFor="message" className="sr-only">
        Message
      </label>
      <Textarea
        id="message"
        value={message}
        onChange={(event) => setMessage(event.target.value)}
        placeholder="What's on your mind?"
        aria-describedby="remaining"
        aria-invalid={remaining < 0}
        readOnly={sharing}
        className="min-h-20 bg-composer shadow-none md:text-base"
      />
      <p
        id="remaining"
        className={cn(
          "mt-2 text-xs text-muted-foreground tabular-nums",
          remaining < 0 && "font-bold text-destructive"
        )}
      >
        {remaining < 0
          ? `${-remaining} characters over the limit`
          : `${remaining} characters remaining`}
      </p>

      {photo ? (
        <div className="mt-3 flex items-center gap-3 rounded-md border border-dashed border-input p-3 text-sm">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={photo.preview}
            alt="Photo to share"
            className="size-20 shrink-0 rounded-md object-cover"
          />
          <p className="min-w-0 flex-1 truncate">{photo.file.name}</p>
          <Button
            type="button"
            variant="outline"
            disabled={sharing}
            onClick={removePhoto}
          >
            Remove
          </Button>
        </div>
      ) : (
        <label className="mt-3 flex cursor-pointer flex-col items-center rounded-md border border-dashed border-input px-3 py-4 text-center text-sm text-muted-foreground hover:bg-composer has-focus-visible:border-ring has-focus-visible:ring-[3px] has-focus-visible:ring-ring/50">
          <input
            type="file"
            accept={PHOTO_TYPES}
            onChange={handlePhoto}
            disabled={sharing}
            className="sr-only"
          />
          <ImageIcon aria-hidden className="mb-1.5 size-6" />
          <span>
            <span className="font-bold">Click to add photo</span> (optional)
          </span>
          <span className="mt-0.5 text-xs">JPG, PNG, GIF up to 5MB</span>
        </label>
      )}
      {photoError && (
        <p role="alert" className="mt-2 text-xs text-destructive">
          {photoError}
        </p>
      )}

      <div className="mt-3 flex justify-end">
        <Button
          type="submit"
          size="lg"
          disabled={!canShare}
          className="text-xl font-bold"
        >
          {sharing ? "Sharing..." : "Share"}
        </Button>
      </div>
      {failed && (
        <p role="alert" className="mt-2 text-xs text-destructive">
          Your post wasn&apos;t shared. Check your connection and press Share
          again.
        </p>
      )}
    </form>
  )
}
