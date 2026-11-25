"use client"

import { useState } from "react"
import { teacherApi } from "@/lib/client"
import {
  Button,
  ConfirmButton,
  ErrorText,
  FileInput,
  Loading,
  PageTitle,
  Section,
  Textarea,
  date,
  useAction,
  useLoad,
} from "@/components/dash"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardDescription,
} from "@/components/ui/card"
import { toast } from "@/components/ui/toast"

type Post = {
  id: number
  body: string
  imageUrl: string | null
  createdAt: string
  likeCount: number
}

const MAX = 2000

export default function PostsPage() {
  const { data, error, loading, reload } = useLoad(
    () =>
      teacherApi<{ posts: Post[]; followerCount: number }>(
        "teacher/posts/list"
      ),
    []
  )
  const [body, setBody] = useState("")
  const [image, setImage] = useState<{ url: string; key: string } | null>(null)
  const create = useAction()
  const del = useAction()

  async function publish(e: React.FormEvent) {
    e.preventDefault()
    const res = await create.run(() =>
      teacherApi("teacher/posts/create", {
        body: body.trim(),
        imageUrl: image?.url ?? null,
        imageFileId: image?.key ?? null,
      })
    )
    if (res) {
      setBody("")
      setImage(null)
      toast.add({ title: "Post published" })
      reload()
    }
  }

  async function remove(id: number) {
    const res = await del.run(() =>
      teacherApi("teacher/posts/delete", { postId: id })
    )
    if (res) {
      toast.add({ title: "Post deleted" })
      reload()
    }
  }

  return (
    <div>
      <PageTitle
        actions={
          data && (
            <Badge variant="secondary">
              {data.followerCount} follower{data.followerCount === 1 ? "" : "s"}
            </Badge>
          )
        }
      >
        Posts
      </PageTitle>
      <Section title="New post">
        <form onSubmit={publish} className="flex flex-col gap-3">
          <Textarea
            aria-label="New post"
            placeholder="Share an update with your followers..."
            value={body}
            onChange={(e) => setBody(e.target.value.slice(0, MAX))}
          />
          <p className="text-xs text-muted-foreground">
            {body.length}/{MAX}
          </p>
          {image ? (
            <div className="flex items-start gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={image.url}
                alt=""
                className="h-24 rounded-md object-cover"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setImage(null)}
              >
                Remove image
              </Button>
            </div>
          ) : (
            <FileInput
              folder="teacher-posts"
              accept="image/jpeg,image/png,image/webp,image/gif"
              label="Add image"
              onUploaded={(u) => setImage({ url: u.publicUrl, key: u.key })}
            />
          )}
          <ErrorText>{create.error}</ErrorText>
          <div>
            <Button type="submit" disabled={create.busy || !body.trim()}>
              {create.busy ? "Posting..." : "Post"}
            </Button>
          </div>
        </form>
      </Section>

      <ErrorText>{error || del.error}</ErrorText>
      {loading && !data ? (
        <Loading />
      ) : !data?.posts.length ? (
        <p className="text-sm text-muted-foreground">No posts yet.</p>
      ) : (
        <div className="flex flex-col gap-4">
          {data.posts.map((p) => (
            <Card key={p.id}>
              <CardHeader>
                <CardDescription>
                  {date(p.createdAt)} - {p.likeCount} like
                  {p.likeCount === 1 ? "" : "s"}
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-3">
                <p className="text-sm whitespace-pre-line">{p.body}</p>
                {p.imageUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={p.imageUrl}
                    alt=""
                    className="max-h-80 w-fit rounded-md object-contain"
                  />
                )}
              </CardContent>
              <CardFooter>
                <ConfirmButton
                  disabled={del.busy}
                  message="Delete this post?"
                  onConfirm={() => remove(p.id)}
                >
                  Delete
                </ConfirmButton>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
