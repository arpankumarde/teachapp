"use client"

import { useParams, useRouter } from "next/navigation"
import { useState } from "react"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Button,
  Checkbox,
  ConfirmButton,
  ErrorText,
  Field,
  FileInput,
  Input,
  LinkButton,
  Loading,
  PageTitle,
  Section,
  Textarea,
  money,
  useAction,
  useLoad,
} from "@/components/dash"
import { qs, teacherApi } from "@/lib/client"
import {
  ContentPanels,
  StatusBadge,
  changedFields,
  notify,
} from "../../live-tests/_shared/content"

type Details = {
  id: number
  title: string
  slug: string
  description: string | null
  price: number
  originalPrice: number
  discountPercentage: number | null
  isPublished: boolean
  wasEverPublished: boolean
  visibility: string
  thumbnailUrl: string | null
  thumbnailFileId: string | null
  introVideoUrl: string | null
  introVideoFileId: string | null
  courseIds: number[]
  testIds: number[]
  digitalProductIds: number[]
  items: {
    itemType: "course" | "test" | "digital_product"
    id: number
    title: string
    price: number
    isPublished: boolean
  }[]
}

type Option = { id: number; title: string; price: number; live: boolean }

type Catalog = {
  courses: Option[]
  tests: Option[]
  notes: Option[]
}

async function loadCatalog(): Promise<Catalog> {
  const [courses, tests, products, live] = await Promise.all([
    teacherApi<{ id: number; title: string; price: number; status: string }[]>(
      "teacher/courses/list"
    ),
    teacherApi<
      { id: number; title: string; price: number; isPublished: boolean }[]
    >("teacher/tests/list"),
    teacherApi<{
      products: {
        id: number
        title: string
        price: number
        status: string | null
      }[]
    }>("teacher/products/list" + qs({ page: 1, limit: 100 })),
    teacherApi<{ mockTestIds: number[] }>(
      "teacher/live-tests/list" + qs({ limit: 1 })
    ).catch(() => ({ mockTestIds: [] as number[] })),
  ])
  const liveIds = new Set(live.mockTestIds ?? [])
  return {
    courses: courses.map((c) => ({
      id: c.id,
      title: c.title,
      price: Number(c.price),
      live: c.status === "published",
    })),
    tests: tests
      .filter((t) => !liveIds.has(t.id))
      .map((t) => ({
        id: t.id,
        title: t.title,
        price: Number(t.price),
        live: !!t.isPublished,
      })),
    notes: products.products.map((p) => ({
      id: p.id,
      title: p.title,
      price: Number(p.price),
      live: p.status === "published",
    })),
  }
}

export default function BundleDetailPage() {
  const { id } = useParams<{ id: string }>()
  const bundleId = Number(id)
  const router = useRouter()
  const act = useAction()

  const details = useLoad(
    () => teacherApi<Details>("teacher/bundles/details" + qs({ bundleId })),
    [bundleId]
  )
  const d = details.data

  const setPublished = async (publish: boolean) => {
    const res = await act.run(() =>
      teacherApi<{ message: string }>("teacher/bundles/publish", {
        bundleId,
        publish,
      })
    )
    if (res) {
      notify(publish ? "Bundle published" : "Bundle unpublished", res.message)
      details.reload()
    }
  }

  const remove = async () => {
    const res = await act.run(() =>
      teacherApi("teacher/bundles/delete", { bundleId })
    )
    if (res) {
      notify("Bundle deleted")
      router.push("/dashboard/bundles")
    }
  }

  if (details.loading && !d) return <Loading />
  if (details.error && !d) return <ErrorText>{details.error}</ErrorText>
  if (!d) return null

  return (
    <>
      <PageTitle
        actions={
          <div className="flex flex-wrap gap-2">
            <LinkButton href="/dashboard/bundles">Back</LinkButton>
            {!d.isPublished && (
              <Button
                size="sm"
                disabled={act.busy}
                onClick={() => setPublished(true)}
              >
                Publish
              </Button>
            )}
            {d.isPublished && (
              <Button
                size="sm"
                variant="outline"
                disabled={act.busy}
                onClick={() => setPublished(false)}
              >
                Unpublish
              </Button>
            )}
            <ConfirmButton
              disabled={act.busy}
              message="Delete this bundle?"
              onConfirm={remove}
            >
              Delete
            </ConfirmButton>
          </div>
        }
      >
        {d.title}
      </PageTitle>
      <div className="mb-4 flex flex-wrap gap-2">
        <StatusBadge
          status={
            d.isPublished
              ? "published"
              : d.wasEverPublished
                ? "unpublished"
                : "draft"
          }
        />
        <Badge variant="outline">{d.items.length} items</Badge>
        <Badge variant="outline">
          {money(d.price)} (items worth {money(d.originalPrice)})
        </Badge>
      </div>
      <p className="mb-4 text-sm text-muted-foreground">
        To publish, a bundle needs at least two items and every item must be
        published. Items cannot be changed while the bundle is published.
      </p>
      <ErrorText>{act.error}</ErrorText>

      <Tabs defaultValue="edit">
        <TabsList>
          <TabsTrigger value="edit">Details and items</TabsTrigger>
          <TabsTrigger value="publishing">Visibility and expiry</TabsTrigger>
        </TabsList>
        <TabsContent value="edit" className="pt-2">
          <BundleForm key={JSON.stringify(d)} d={d} onSaved={details.reload} />
        </TabsContent>
        <TabsContent value="publishing" className="pt-2">
          <ContentPanels
            contentType="course_bundle"
            contentId={bundleId}
            onChange={details.reload}
          />
        </TabsContent>
      </Tabs>
    </>
  )
}

function toForm(d: Details) {
  return {
    title: d.title,
    description: d.description ?? "",
    slug: d.slug,
    price: String(d.price),
    thumbnailUrl: d.thumbnailUrl ?? "",
    thumbnailFileId: d.thumbnailFileId ?? "",
    introVideoUrl: d.introVideoUrl ?? "",
    introVideoFileId: d.introVideoFileId ?? "",
    courseIds: [...d.courseIds].sort((a, b) => a - b),
    testIds: [...d.testIds].sort((a, b) => a - b),
    digitalProductIds: [...d.digitalProductIds].sort((a, b) => a - b),
  }
}

type Form = ReturnType<typeof toForm>

function toPayload(f: Form) {
  return {
    title: f.title,
    description: f.description || null,
    slug: f.slug,
    price: Number(f.price) || 0,
    thumbnailUrl: f.thumbnailUrl || null,
    thumbnailFileId: f.thumbnailFileId || null,
    introVideoUrl: f.introVideoUrl || null,
    introVideoFileId: f.introVideoFileId || null,
    courseIds: [...f.courseIds].sort((a, b) => a - b),
    testIds: [...f.testIds].sort((a, b) => a - b),
    digitalProductIds: [...f.digitalProductIds].sort((a, b) => a - b),
  }
}

function BundleForm({ d, onSaved }: { d: Details; onSaved: () => void }) {
  const [base] = useState(() => toForm(d))
  const [f, setF] = useState<Form>(base)
  const act = useAction()
  const catalog = useLoad(loadCatalog, [])
  const set = <K extends keyof Form>(k: K, v: Form[K]) =>
    setF((p) => ({ ...p, [k]: v }))

  const toggle = (
    k: "courseIds" | "testIds" | "digitalProductIds",
    id: number,
    on: boolean
  ) => set(k, on ? [...f[k], id] : f[k].filter((x) => x !== id))

  const selectedTotal = catalog.data
    ? [
        ...catalog.data.courses.filter((o) => f.courseIds.includes(o.id)),
        ...catalog.data.tests.filter((o) => f.testIds.includes(o.id)),
        ...catalog.data.notes.filter((o) => f.digitalProductIds.includes(o.id)),
      ].reduce((n, o) => n + o.price, 0)
    : null

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    const changes = changedFields(toPayload(f), toPayload(base))
    if (!Object.keys(changes).length) {
      notify("Nothing to save")
      return
    }
    const res = await act.run(() =>
      teacherApi("teacher/bundles/update", { bundleId: d.id, ...changes })
    )
    if (res) {
      notify("Bundle saved")
      onSaved()
    }
  }

  // Items already in the bundle that the pickers do not list (another
  // teammate's item, or one filtered out) stay visible here.
  const known = new Set(
    catalog.data
      ? [
          ...catalog.data.courses.map((o) => `course-${o.id}`),
          ...catalog.data.tests.map((o) => `test-${o.id}`),
          ...catalog.data.notes.map((o) => `digital_product-${o.id}`),
        ]
      : []
  )
  const extra = catalog.data
    ? d.items.filter((i) => !known.has(`${i.itemType}-${i.id}`))
    : []

  return (
    <form onSubmit={save}>
      <Section title="Details">
        <Field label="Title">
          <Input
            required
            minLength={3}
            value={f.title}
            onChange={(e) => set("title", e.target.value)}
          />
        </Field>
        <Field label="Description">
          <Textarea
            value={f.description}
            onChange={(e) => set("description", e.target.value)}
          />
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field
            label="Bundle price (Rs)"
            hint={
              selectedTotal !== null
                ? `Selected items are worth ${money(selectedTotal)}.`
                : undefined
            }
          >
            <Input
              type="number"
              min={0}
              value={f.price}
              onChange={(e) => set("price", e.target.value)}
            />
          </Field>
          <Field label="URL slug">
            <Input
              value={f.slug}
              onChange={(e) => set("slug", e.target.value)}
            />
          </Field>
        </div>
      </Section>

      <Section title="Items">
        {catalog.loading && <Loading />}
        <ErrorText>{catalog.error}</ErrorText>
        {d.isPublished && (
          <p className="text-sm text-muted-foreground">
            Unpublish the bundle to change its items.
          </p>
        )}
        {catalog.data && (
          <div className="grid gap-4 md:grid-cols-3">
            <ItemGroup
              title="Courses"
              options={catalog.data.courses}
              selected={f.courseIds}
              disabled={d.isPublished}
              onToggle={(id, on) => toggle("courseIds", id, on)}
            />
            <ItemGroup
              title="Test series"
              options={catalog.data.tests}
              selected={f.testIds}
              disabled={d.isPublished}
              onToggle={(id, on) => toggle("testIds", id, on)}
            />
            <ItemGroup
              title="Study notes"
              options={catalog.data.notes}
              selected={f.digitalProductIds}
              disabled={d.isPublished}
              onToggle={(id, on) => toggle("digitalProductIds", id, on)}
            />
          </div>
        )}
        {extra.length > 0 && (
          <div className="text-sm">
            Also in this bundle:{" "}
            {extra.map((i) => `${i.title} (${i.itemType})`).join(", ")}
          </div>
        )}
      </Section>

      <Section title="Media">
        <Field label="Cover image">
          <div className="flex flex-col gap-2">
            {f.thumbnailUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={f.thumbnailUrl}
                alt="Cover"
                className="h-24 w-auto self-start rounded-md border"
              />
            )}
            <FileInput
              folder="bundle-thumbnails"
              accept="image/*"
              onUploaded={(u) =>
                setF((p) => ({
                  ...p,
                  thumbnailUrl: u.publicUrl,
                  thumbnailFileId: u.key,
                }))
              }
            />
          </div>
        </Field>
        <Field label="Intro video">
          <div className="flex flex-col gap-2">
            {f.introVideoUrl && (
              <a
                href={f.introVideoUrl}
                target="_blank"
                rel="noreferrer"
                className="text-sm underline underline-offset-4"
              >
                Current video
              </a>
            )}
            <FileInput
              folder="bundle-videos"
              accept="video/*"
              onUploaded={(u) =>
                setF((p) => ({
                  ...p,
                  introVideoUrl: u.publicUrl,
                  introVideoFileId: u.key,
                }))
              }
            />
          </div>
        </Field>
        {(f.thumbnailUrl || f.introVideoUrl) && (
          <div className="flex gap-2">
            {f.thumbnailUrl && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  setF((p) => ({ ...p, thumbnailUrl: "", thumbnailFileId: "" }))
                }
              >
                Remove cover
              </Button>
            )}
            {f.introVideoUrl && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  setF((p) => ({
                    ...p,
                    introVideoUrl: "",
                    introVideoFileId: "",
                  }))
                }
              >
                Remove video
              </Button>
            )}
          </div>
        )}
      </Section>

      <ErrorText>{act.error}</ErrorText>
      <Button type="submit" disabled={act.busy}>
        {act.busy ? "Saving..." : "Save changes"}
      </Button>
    </form>
  )
}

function ItemGroup({
  title,
  options,
  selected,
  disabled,
  onToggle,
}: {
  title: string
  options: Option[]
  selected: number[]
  disabled: boolean
  onToggle: (id: number, on: boolean) => void
}) {
  return (
    <div className="flex flex-col gap-2">
      <h3 className="font-medium">
        {title} ({selected.length})
      </h3>
      {options.length === 0 && (
        <p className="text-sm text-muted-foreground">None yet.</p>
      )}
      <div className="flex max-h-72 flex-col gap-2 overflow-y-auto">
        {options.map((o) => (
          <Checkbox
            key={o.id}
            label={`${o.title} - ${money(o.price)}${o.live ? "" : " (not published)"}`}
            checked={selected.includes(o.id)}
            disabled={disabled}
            onCheckedChange={(v) => onToggle(o.id, v)}
          />
        ))}
      </div>
    </div>
  )
}
