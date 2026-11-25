"use client"

import { useState } from "react"
import { useParams } from "next/navigation"
import { qs, teacherApi } from "@/lib/client"
import {
  Button,
  ConfirmButton,
  ErrorText,
  Field,
  FileInput,
  Input,
  LinkButton,
  Loading,
  PageTitle,
  Section,
  Select,
  Textarea,
  useAction,
  useLoad,
} from "@/components/dash"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardFooter } from "@/components/ui/card"
import { toast } from "@/components/ui/toast"
import { ORG_TYPES, csv } from "../../_kit"
import { loadOrgProfile, type OrgProfile } from "../actions"

const SIZES = ["1-10", "11-50", "51-200", "201-500", "501-1000", "1000+"]
const SOCIAL_KEYS = [
  "facebook",
  "twitter",
  "linkedin",
  "instagram",
  "youtube",
] as const

type GalleryItem = {
  id: number
  mediaType: "photo" | "video"
  url: string
  fileId: string | null
  caption: string | null
}

function EditForm({ id, org }: { id: string; org: OrgProfile }) {
  const [f, setF] = useState(() => ({
    name: org.name,
    orgType: org.orgType,
    description: org.description ?? "",
    location: org.location ?? "",
    websiteUrl: org.websiteUrl ?? "",
    phoneNumber: org.phoneNumber ?? "",
    foundedYear: org.foundedYear ? String(org.foundedYear) : "",
    instituteSize: org.instituteSize ?? "",
    specialties: (org.specialties ?? []).join(", "),
    logoUrl: org.logoUrl ?? "",
    logoFileId: "",
    coverImageUrl: org.coverImageUrl ?? "",
    coverImageFileId: "",
    social: Object.fromEntries(
      SOCIAL_KEYS.map((k) => [k, org.socialLinks?.[k] ?? ""])
    ) as Record<(typeof SOCIAL_KEYS)[number], string>,
  }))
  const { busy, error, run } = useAction()
  const set = (patch: Partial<typeof f>) => setF((p) => ({ ...p, ...patch }))

  async function save(e: React.FormEvent) {
    e.preventDefault()
    const social = Object.fromEntries(
      SOCIAL_KEYS.map((k) => [k, f.social[k].trim() || undefined])
    )
    const specialties = csv(f.specialties)
    const res = await run(() =>
      teacherApi("teacher/organizations/update", {
        organizationId: id,
        name: f.name.trim(),
        orgType: f.orgType,
        description: f.description.trim() || null,
        location: f.location.trim() || null,
        websiteUrl: f.websiteUrl.trim() || null,
        phoneNumber: f.phoneNumber.trim() || null,
        logoUrl: f.logoUrl || null,
        logoFileId: f.logoFileId || null,
        coverImageUrl: f.coverImageUrl || null,
        coverImageFileId: f.coverImageFileId || null,
        foundedYear: f.foundedYear.trim() ? Number(f.foundedYear) : null,
        instituteSize: f.instituteSize || null,
        specialties: specialties.length ? specialties : null,
        socialLinks: Object.values(social).some(Boolean) ? social : null,
      })
    )
    if (res) toast.add({ title: "Organisation page saved" })
  }

  return (
    <form onSubmit={save} className="flex flex-col gap-2">
      <Section title="Details">
        <Field label="Name">
          <Input
            required
            minLength={2}
            maxLength={120}
            value={f.name}
            onChange={(e) => set({ name: e.target.value })}
          />
        </Field>
        <Field label="Type">
          <Select
            options={ORG_TYPES}
            value={f.orgType}
            onChange={(e) => set({ orgType: e.target.value })}
          />
        </Field>
        <Field label="About" hint="HTML is allowed and cleaned on save.">
          <Textarea
            rows={6}
            value={f.description}
            onChange={(e) => set({ description: e.target.value })}
          />
        </Field>
        <Field label="Location" hint="For example: Patna, Bihar">
          <Input
            value={f.location}
            onChange={(e) => set({ location: e.target.value })}
          />
        </Field>
        <Field label="Website">
          <Input
            value={f.websiteUrl}
            onChange={(e) => set({ websiteUrl: e.target.value })}
          />
        </Field>
        <Field label="Phone">
          <Input
            value={f.phoneNumber}
            maxLength={30}
            onChange={(e) => set({ phoneNumber: e.target.value })}
          />
        </Field>
        <Field label="Founded year">
          <Input
            type="number"
            min={1800}
            max={2100}
            value={f.foundedYear}
            onChange={(e) => set({ foundedYear: e.target.value })}
          />
        </Field>
        <Field label="Institute size">
          <Select
            options={[
              { value: "", label: "Not set" },
              ...SIZES.map((s) => ({ value: s, label: `${s} people` })),
            ]}
            value={f.instituteSize}
            onChange={(e) => set({ instituteSize: e.target.value })}
          />
        </Field>
        <Field label="Specialties" hint="Comma separated, up to 20.">
          <Input
            value={f.specialties}
            onChange={(e) => set({ specialties: e.target.value })}
          />
        </Field>
      </Section>

      <Section title="Logo and cover">
        <Field label="Logo">
          <div className="flex flex-col gap-2">
            {f.logoUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={f.logoUrl}
                alt=""
                className="size-20 rounded-md object-cover"
              />
            )}
            <FileInput
              folder="organization-logos"
              accept="image/*"
              label="Upload logo"
              onUploaded={(u) =>
                set({ logoUrl: u.publicUrl, logoFileId: u.key })
              }
            />
            {f.logoUrl && (
              <div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => set({ logoUrl: "", logoFileId: "" })}
                >
                  Remove logo
                </Button>
              </div>
            )}
          </div>
        </Field>
        <Field label="Cover image">
          <div className="flex flex-col gap-2">
            {f.coverImageUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={f.coverImageUrl}
                alt=""
                className="h-28 w-full max-w-md rounded-md object-cover"
              />
            )}
            <FileInput
              folder="organization-covers"
              accept="image/*"
              label="Upload cover image"
              onUploaded={(u) =>
                set({ coverImageUrl: u.publicUrl, coverImageFileId: u.key })
              }
            />
            {f.coverImageUrl && (
              <div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    set({ coverImageUrl: "", coverImageFileId: "" })
                  }
                >
                  Remove cover
                </Button>
              </div>
            )}
          </div>
        </Field>
      </Section>

      <Section title="Social links">
        {SOCIAL_KEYS.map((k) => (
          <Field key={k} label={k[0].toUpperCase() + k.slice(1)}>
            <Input
              value={f.social[k]}
              onChange={(e) =>
                set({ social: { ...f.social, [k]: e.target.value } })
              }
            />
          </Field>
        ))}
      </Section>

      <ErrorText>{error}</ErrorText>
      <div>
        <Button type="submit" disabled={busy}>
          {busy ? "Saving..." : "Save page"}
        </Button>
      </div>
    </form>
  )
}

function Gallery({ id }: { id: string }) {
  const { data, error, loading, reload } = useLoad(
    () =>
      teacherApi<{ items: GalleryItem[] }>(
        "teacher/organizations/gallery/list" + qs({ organizationId: id })
      ),
    [id]
  )
  const [caption, setCaption] = useState("")
  const act = useAction()

  async function add(mediaType: "photo" | "video", url: string, key: string) {
    const res = await act.run(() =>
      teacherApi("teacher/organizations/gallery/add", {
        organizationId: id,
        mediaType,
        url,
        fileId: key || null,
        caption: caption.trim() || null,
      })
    )
    if (res) {
      setCaption("")
      toast.add({
        title: mediaType === "photo" ? "Photo added" : "Video added",
      })
      reload()
    }
  }

  async function remove(item: GalleryItem) {
    const res = await act.run(() =>
      teacherApi("teacher/organizations/gallery/delete", {
        galleryItemId: item.id,
      })
    )
    if (res) {
      toast.add({ title: "Removed from gallery" })
      reload()
    }
  }

  const items = data?.items ?? []

  return (
    <Section title={`Gallery (${items.length}/40)`}>
      <Field label="Caption for the next upload">
        <Input
          value={caption}
          maxLength={200}
          onChange={(e) => setCaption(e.target.value)}
        />
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Add photo">
          <FileInput
            folder="organization-gallery"
            accept="image/*"
            label="Add photo"
            onUploaded={(u) => add("photo", u.publicUrl, u.key)}
          />
        </Field>
        <Field label="Add video">
          <FileInput
            folder="organization-gallery-videos"
            accept="video/*"
            label="Add video"
            onUploaded={(u) => add("video", u.publicUrl, u.key)}
          />
        </Field>
      </div>
      <ErrorText>{error || act.error}</ErrorText>
      {loading && !data ? (
        <Loading />
      ) : items.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No photos or videos yet.
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
          {items.map((g) => (
            <Card key={g.id} size="sm">
              <CardContent className="flex flex-col gap-2">
                {g.mediaType === "photo" ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={g.url}
                    alt={g.caption ?? ""}
                    className="aspect-video w-full rounded-md object-cover"
                  />
                ) : (
                  <video
                    src={g.url}
                    controls
                    className="aspect-video w-full rounded-md"
                  />
                )}
                <div className="flex items-center gap-2 text-sm">
                  <Badge variant="outline">{g.mediaType}</Badge>
                  <span className="truncate">{g.caption}</span>
                </div>
              </CardContent>
              <CardFooter>
                <ConfirmButton
                  disabled={act.busy}
                  message="Remove this item from the gallery?"
                  onConfirm={() => remove(g)}
                >
                  Remove
                </ConfirmButton>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}
    </Section>
  )
}

export default function EditOrganizationPage() {
  const { id } = useParams<{ id: string }>()
  const { data, error, loading } = useLoad(async () => {
    const mine = await teacherApi<{
      organizations: {
        id: string
        slug: string
        name: string
        isCreator: boolean
      }[]
    }>("teacher/organizations/mine")
    const org = mine.organizations.find((o) => o.id === id)
    if (!org) throw new Error("Organisation not found among yours.")
    if (!org.isCreator)
      throw new Error("Only the organisation's creator can edit its page.")
    return loadOrgProfile(org.slug)
  }, [id])

  return (
    <div>
      <PageTitle
        actions={
          <LinkButton href="/dashboard/profile/organization">Back</LinkButton>
        }
      >
        {data ? `Edit ${data.name}` : "Edit organisation"}
      </PageTitle>
      <ErrorText>{error}</ErrorText>
      {loading && !data ? (
        <Loading />
      ) : (
        data && (
          <>
            <EditForm key={data.id} id={id} org={data} />
            <div className="mt-6">
              <Gallery id={id} />
            </div>
          </>
        )
      )}
    </div>
  )
}
