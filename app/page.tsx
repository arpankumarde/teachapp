import { GraduationCap, Languages, MapPin, Star } from "lucide-react"
import type { Metadata } from "next"
import { redirect } from "next/navigation"
import type { Slide } from "@/components/site/banners"
import { EventsPopup } from "@/components/site/events-popup"
import { FormPopup } from "@/components/site/form-popup"
import { JsonLd } from "@/components/site/json-ld"
import { imageOf } from "@/components/site/product"
import { THEME_PARTS } from "@/components/themes"
import type { HomeData } from "@/components/themes/home-data"
import {
  freeShelvesOf,
  getFollow,
  getStoreProfile,
  shelvesOf,
} from "@/lib/catalog"
import { getEvents, openInvites } from "@/lib/events"
import { promotedForm } from "@/lib/forms"
import { flags } from "@/lib/flags"
import { getOfferings } from "@/lib/live-server"
import { getPosts } from "@/lib/posts"
import { getStoreQuotes, MIN_RATINGS, summaryOf } from "@/lib/reviews"
import { getToken } from "@/lib/session"
import { browseDestinations, landingPath } from "@/lib/site-links"
import { socialLinks } from "@/lib/social-links"
import { getTheme } from "@/lib/store-theme"

const ARTWORK_SLIDES = 6

export const metadata: Metadata = { alternates: { canonical: "/" } }

function tidyPlace(place: string) {
  return place
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean)
    .join(", ")
}

function firstParagraph(text: string) {
  return text.split(/\n\s*\n/)[0]?.trim() ?? ""
}

export default async function Home() {
  const profile = await getStoreProfile()
  const { teacher, store } = profile

  if (store.appearance?.nav?.home) {
    const [posts, events] = await Promise.all([
      getPosts(store.id),
      getEvents(store.id),
    ])
    const landing = landingPath(
      browseDestinations({
        profile,
        posts,
        ownTypes: store.postTypes,
        hasEvents: events.length > 0,
      }),
      store.appearance
    )
    if (landing) redirect(landing)
  }

  const offerings = flags.oneOnOne ? await getOfferings(teacher.slug) : null
  const live =
    offerings?.enabled && offerings.prices
      ? Math.min(offerings.prices.trialShort, offerings.prices.trialFull)
      : null

  const shelves = shelvesOf(profile)
  const freeShelves = freeShelvesOf(profile)
  const freeCount = freeShelves.reduce((n, s) => n + s.items.length, 0)
  const totalCount = shelves.reduce((n, s) => n + s.items.length, 0)
  const freePicks =
    freeCount && freeCount < totalCount
      ? freeShelves.flatMap((s) =>
          s.items.map((item) => ({ item, kind: s.kind }))
        )
      : []

  const index = [
    ...shelves.map((s) => ({
      kind: s.kind,
      href: `/${s.path}`,
      label: s.label,
      count: s.items.length,
    })),
    ...(freeCount
      ? [
          {
            kind: "free" as const,
            href: "/free",
            label: "Free to try",
            count: freeCount,
          },
        ]
      : []),
  ]

  const trust = [
    teacher.yearsOfExperience
      ? {
          icon: GraduationCap,
          text: `${teacher.yearsOfExperience} years teaching`,
        }
      : null,
    teacher.languages?.length
      ? { icon: Languages, text: teacher.languages.join(", ") }
      : null,
    teacher.location
      ? { icon: MapPin, text: tidyPlace(teacher.location) }
      : null,
  ].filter((t) => t !== null)

  const followers = profile.followerCount ?? 0
  const subjects = (teacher.expertiseAreas ?? []).slice(0, 8)

  const ratings = summaryOf(shelves.flatMap((s) => s.items))
  if (ratings && ratings.count >= MIN_RATINGS)
    trust.unshift({
      icon: Star,
      text: `${ratings.average.toFixed(1)} average from ${ratings.count.toLocaleString("en-IN")} ratings`,
    })

  // Three at most, the most telling first. Bundles repeat other products'
  // questions, so only test series are counted.
  const questions = shelves
    .filter((s) => s.kind === "test")
    .flatMap((s) => s.items)
    .reduce((n, i) => n + (i.totalQuestions ?? 0), 0)
  const stats = [
    ratings && ratings.count >= MIN_RATINGS
      ? {
          value: ratings.average.toFixed(1),
          label: `${ratings.count.toLocaleString("en-IN")} ratings`,
          star: true,
        }
      : null,
    questions >= 200
      ? {
          value: `${(Math.floor(questions / 100) * 100).toLocaleString("en-IN")}+`,
          label: "Practice questions",
        }
      : null,
    teacher.yearsOfExperience
      ? { value: `${teacher.yearsOfExperience}`, label: "Years teaching" }
      : null,
    teacher.languages?.length
      ? {
          value: teacher.languages.join(", "),
          label: teacher.languages.length > 1 ? "Languages" : "Language",
        }
      : null,
  ]
    .filter((s) => s !== null)
    .slice(0, 3)

  const [quotes, posts, events, promoted] = await Promise.all([
    getStoreQuotes(profile.tests, teacher.slug),
    getPosts(store.id),
    getEvents(store.id),
    promotedForm(store.teacherId),
  ])

  // Only the empty store's home has a Follow button.
  const token = shelves.length ? null : await getToken()
  const follow = token ? await getFollow(teacher.slug, token) : null

  const intro = teacher.bio ? firstParagraph(teacher.bio) : ""

  // The teacher's own banners when uploaded, otherwise their product artwork.
  const artwork: Slide[] = shelves
    .flatMap((s) =>
      s.items.flatMap((item) => {
        const imageUrl = imageOf(item)
        return imageUrl
          ? [
              {
                imageUrl,
                href: `/${s.kind}/${encodeURIComponent(item.slug)}`,
                alt: item.title,
              },
            ]
          : []
      })
    )
    .slice(0, ARTWORK_SLIDES)
  const slides: Slide[] = store.banners.length ? store.banners : artwork

  const { Home: ThemeHome } = THEME_PARTS[await getTheme()]
  const data: HomeData = {
    store,
    teacherName: teacher.displayName,
    shelves,
    index,
    freePicks,
    freeCount,
    trust,
    stats,
    subjects,
    intro,
    socials: socialLinks(teacher.socialLinks),
    follow: {
      signedIn: !!token,
      following: follow?.following ?? false,
      followers: follow?.followers ?? followers,
    },
    slides,
    live,
    quotes,
    posts,
  }

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "EducationalOrganization",
          name: store.name,
          url: store.origin,
          description: store.tagline ?? undefined,
          logo: store.avatarUrl ?? undefined,
        }}
      />

      <ThemeHome {...data} />
      {/* The corner holds one card: a promoted form takes it, and events stay on the headline. */}
      {promoted ? (
        <FormPopup form={promoted} />
      ) : (
        <EventsPopup events={openInvites(events)} />
      )}
    </>
  )
}
