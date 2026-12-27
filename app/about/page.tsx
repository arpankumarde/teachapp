import { GraduationCap, Languages, MapPin } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"
import { Bio } from "@/components/site/bio"
import { ContactList } from "@/components/site/contact-list"
import { JsonLd } from "@/components/site/json-ld"
import { MessageArt } from "@/components/site/message-art"
import { SectionIcon } from "@/components/site/section-icon"
import { CONTAINER, SOCIAL_ICONS } from "@/components/site/shell"
import { StoreRatings } from "@/components/site/store-ratings"
import { TONES, type Tone } from "@/components/site/tone"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { buttonVariants } from "@/components/ui/button"
import { layoutBio } from "@/lib/bio"
import {
  freeShelvesOf,
  getFollow,
  getStoreProfile,
  itemsOf,
  SECTIONS,
  shelvesOf,
} from "@/lib/catalog"
import { contactLinks } from "@/lib/contact-links"
import {
  getStoreReviews,
  MIN_RATINGS,
  quotesFrom,
  summaryOf,
} from "@/lib/reviews"
import { getToken } from "@/lib/session"
import { socialLinks } from "@/lib/social-links"
import { cn, unbroken } from "@/lib/utils"
import { FollowCard } from "./follow-card"

const LIST = new Intl.ListFormat("en-GB")

const HEADING =
  "text-[clamp(1.5rem,3vw,2rem)] leading-tight font-bold tracking-[-0.02em]"

type Offer = {
  kind: Tone
  href: string
  label: string
  blurb: string
}

export async function generateMetadata(): Promise<Metadata> {
  const { store, teacher } = await getStoreProfile()
  return {
    title: "About",
    description: teacher.tagline ?? `About ${store.name} and its teacher.`,
    alternates: { canonical: "/about" },
  }
}

export default async function AboutPage() {
  const profile = await getStoreProfile()
  const { store, teacher } = profile
  const socials = socialLinks(teacher.socialLinks)

  const contact = contactLinks({
    ...store.contact,
    website: store.contact.website ?? teacher.websiteUrl ?? null,
  })

  const years = teacher.yearsOfExperience
  const facts = [
    years
      ? {
          icon: GraduationCap,
          text: `${years} ${years === 1 ? "year" : "years"} teaching`,
        }
      : null,
    teacher.languages?.length
      ? {
          icon: Languages,
          text: `Teaches in ${LIST.format(teacher.languages)}`,
        }
      : null,
    teacher.location
      ? {
          icon: MapPin,
          text: teacher.location
            .split(",")
            .map((p) => p.trim())
            .filter(Boolean)
            .join(", "),
        }
      : null,
  ].filter((f) => f !== null)

  const bio = layoutBio(teacher.bio)
  const expertise = teacher.expertiseAreas?.filter(Boolean) ?? []

  const offers: Offer[] = SECTIONS.flatMap(({ kind, path, label, blurb }) => {
    if (!itemsOf(profile, kind).length) return []
    return [{ kind, href: `/${path}`, label, blurb }]
  })
  if (freeShelvesOf(profile).length)
    offers.push({
      kind: "free",
      href: "/free",
      label: "Free to try",
      blurb: "Open these after a quick sign in, with nothing to pay.",
    })

  const summary = summaryOf(shelvesOf(profile).flatMap((s) => s.items))
  const ratings = summary && summary.count >= MIN_RATINGS ? summary : null
  const token = await getToken()
  const [reviews, follow] = await Promise.all([
    ratings ? getStoreReviews(profile.tests, teacher.slug) : [],
    token ? getFollow(teacher.slug, token) : null,
  ])

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "EducationalOrganization",
          name: store.name,
          url: store.origin,
          logo: store.avatarUrl ?? undefined,
          email: store.contact.email ?? undefined,
          telephone: store.contact.phone ?? undefined,
          sameAs: socials.map((s) => s.href),
        }}
      />

      <div
        className={cn(CONTAINER, "flex flex-col gap-12 pt-4 sm:gap-16 sm:pt-6")}
      >
        <div className="grid gap-3 sm:gap-4 lg:grid-cols-[minmax(0,1.9fr)_minmax(0,1fr)]">
          <div className="flex flex-col justify-between gap-10 rounded-[1.75rem] bg-paper-test p-6 sm:rounded-[2rem] sm:p-10 lg:p-12">
            <div>
              <h1 className="text-[clamp(2.25rem,5.4vw,4rem)] leading-[1.04] font-extrabold tracking-[-0.035em] text-balance wrap-anywhere">
                About {store.name}
              </h1>
              {store.tagline && (
                <p className="mt-4 max-w-2xl text-lg leading-snug font-semibold text-balance text-paper-test-ink sm:text-xl">
                  {unbroken(store.tagline)}
                </p>
              )}
              {bio.lead && (
                <p className="mt-4 max-w-[62ch] text-base leading-relaxed text-pretty wrap-anywhere whitespace-pre-line sm:text-lg">
                  {bio.lead}
                </p>
              )}
            </div>

            {expertise.length > 0 && (
              <section aria-labelledby="exams">
                <h2 id="exams" className="text-lg font-bold tracking-[-0.01em]">
                  Exams and subjects
                </h2>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {expertise.map((e) => (
                    <li
                      key={e}
                      className="rounded-full bg-card px-4 py-1.5 font-medium wrap-anywhere text-paper-test-ink"
                    >
                      {e}
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>

          <aside
            aria-label="Profile"
            className="flex flex-col rounded-[1.75rem] bg-paper-course text-paper-course-ink sm:rounded-[2rem]"
          >
            <div className="flex flex-1 flex-col justify-center gap-6 p-6 sm:max-lg:flex-row sm:max-lg:items-center sm:max-lg:justify-start sm:max-lg:gap-8 sm:max-lg:p-10 lg:p-8">
              <Avatar className="m-1.5 size-32 shrink-0 ring-6 ring-card sm:size-40">
                {store.avatarUrl && (
                  <AvatarImage src={store.avatarUrl} alt="" />
                )}
                <AvatarFallback className="bg-primary text-5xl font-bold text-primary-foreground">
                  {store.name.slice(0, 1)}
                </AvatarFallback>
              </Avatar>
              <div className="flex min-w-0 flex-col gap-4">
                <p className="font-heading text-2xl leading-tight font-bold tracking-[-0.015em] wrap-anywhere text-foreground">
                  {store.displayName}
                </p>
                {facts.length > 0 && (
                  <ul className="flex flex-col gap-2.5">
                    {facts.map(({ icon: Icon, text }) => (
                      <li key={text} className="flex items-start gap-2.5">
                        <Icon className="mt-0.5 size-5 shrink-0" aria-hidden />
                        {text}
                      </li>
                    ))}
                  </ul>
                )}
                {socials.length > 0 && (
                  <ul
                    aria-label="Social links"
                    className="flex flex-wrap gap-2"
                  >
                    {socials.map(({ network, label, href }) => {
                      const Icon = SOCIAL_ICONS[network]
                      return (
                        <li key={network}>
                          <a
                            href={href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex h-10 items-center gap-2 rounded-full bg-card px-4 text-[0.9375rem] font-semibold outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/40"
                          >
                            <Icon className="size-4.5" aria-hidden />
                            {label}
                          </a>
                        </li>
                      )
                    })}
                  </ul>
                )}
              </div>
            </div>
            {/* The follow card has the same blue paper, so it reads as the foot
                of this panel. */}
            <div className="mx-6 border-t border-paper-course-ink/20 sm:max-lg:mx-10 lg:mx-8 [&>#follow]:px-0">
              <FollowCard
                storeName={store.name}
                signedIn={!!token}
                following={follow?.following ?? false}
                followers={follow?.followers ?? profile.followerCount ?? 0}
              />
            </div>
          </aside>
        </div>

        {bio.body.length > 0 && (
          <Bio
            title={`More about ${store.name}`}
            body={bio.body}
            folded={bio.folded}
          />
        )}

        {offers.length > 0 && (
          <section aria-labelledby="offers" className="flex flex-col gap-5">
            <h2 id="offers" className={HEADING}>
              What you can study here
            </h2>
            {/* Cells overlap by a pixel so that their lines meet. */}
            <ul
              className={cn(
                "grid overflow-hidden rounded-[1.75rem] border bg-card",
                offers.length > 4
                  ? "sm:grid-cols-2 lg:grid-cols-3"
                  : offers.length === 4
                    ? "sm:grid-cols-2 lg:grid-cols-4"
                    : "sm:auto-cols-fr sm:grid-flow-col"
              )}
            >
              {offers.map((o) => (
                <li key={o.href} className="-ms-px -mt-px border-s border-t">
                  <Link
                    href={o.href}
                    className="group flex h-full items-start gap-4 p-5 outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:ring-inset sm:flex-col sm:gap-6 sm:p-7"
                  >
                    <span
                      className={cn(
                        "flex size-13 shrink-0 items-center justify-center rounded-2xl",
                        TONES[o.kind].paper,
                        TONES[o.kind].ink
                      )}
                    >
                      <SectionIcon kind={o.kind} className="size-6" />
                    </span>
                    <span>
                      <span className="block font-heading text-xl leading-tight font-bold tracking-[-0.01em] group-hover:underline">
                        {o.label}
                      </span>
                      <span className="mt-1.5 block text-[0.9375rem] leading-relaxed text-pretty text-muted-foreground">
                        {o.blurb}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {ratings && (
          <StoreRatings
            average={ratings.average}
            count={ratings.count}
            reviews={reviews.length >= MIN_RATINGS ? reviews : []}
            testsOnly={summaryOf(profile.tests)?.count !== ratings.count}
            quotes={quotesFrom(reviews)}
          />
        )}

        <section
          aria-labelledby="contact"
          className="flex items-center justify-between gap-10 rounded-[1.75rem] bg-paper-notes p-6 sm:rounded-[2rem] sm:p-10 lg:px-12"
        >
          <div className="flex min-w-0 flex-col items-start gap-6">
            <div>
              <h2 id="contact" className={HEADING}>
                Get in touch
              </h2>
              <p className="mt-2 max-w-xl text-base leading-relaxed text-pretty sm:text-lg">
                Ask about anything in the store, or get help with something you
                have bought.
              </p>
            </div>
            {contact.length > 0 && <ContactList links={contact} />}
            <Link
              href="/contact"
              className={cn(
                buttonVariants({ size: "lg" }),
                "h-12 px-6 text-base"
              )}
            >
              Send a message
            </Link>
          </div>
          <MessageArt className="hidden w-52 shrink-0 md:block lg:me-6" />
        </section>
      </div>
    </>
  )
}
