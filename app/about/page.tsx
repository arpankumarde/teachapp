import type { Metadata } from "next"
import Link from "next/link"
import { ContactList } from "@/components/site/contact-list"
import { JsonLd } from "@/components/site/json-ld"
import { PageHeader } from "@/components/site/page-header"
import { RatingBento } from "@/components/site/rating-bento"
import { CONTAINER } from "@/components/site/shell"
import { Avatar, AvatarImage } from "@/components/ui/avatar"
import { getFollow, getStoreProfile, shelvesOf } from "@/lib/catalog"
import { contactLinks } from "@/lib/contact-links"
import {
  getStoreReviews,
  MIN_RATINGS,
  quotesFrom,
  summaryOf,
} from "@/lib/reviews"
import { getToken } from "@/lib/session"
import { socialLinks } from "@/lib/social-links"
import { cn } from "@/lib/utils"
import { FollowCard } from "./follow-card"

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

  const facts = [
    teacher.yearsOfExperience
      ? { label: "Teaching for", value: `${teacher.yearsOfExperience} years` }
      : null,
    teacher.languages?.length
      ? { label: "Teaches in", value: teacher.languages.join(", ") }
      : null,
    teacher.location
      ? {
          label: "Based in",
          value: teacher.location
            .split(",")
            .map((p) => p.trim())
            .filter(Boolean)
            .join(", "),
        }
      : null,
  ].filter((f) => f !== null)

  const expertise = teacher.expertiseAreas?.filter(Boolean) ?? []

  const shelves = shelvesOf(profile)
  const items = shelves.flatMap((s) => s.items)
  const summary = summaryOf(items)
  const ratings = summary && summary.count >= MIN_RATINGS ? summary : null
  const token = await getToken()
  const [reviews, follow] = await Promise.all([
    ratings ? getStoreReviews(profile.tests, teacher.slug) : [],
    token ? getFollow(teacher.slug, token) : null,
  ])
  const followCard = (
    <FollowCard
      storeName={store.name}
      signedIn={!!token}
      following={follow?.following ?? false}
      followers={follow?.followers ?? profile.followerCount ?? 0}
    />
  )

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

      <PageHeader
        title={`About ${store.name}`}
        tone="test"
        lede={store.tagline}
      >
        {store.displayName !== store.name && (
          <p className="mt-4 text-lg font-medium">By {store.displayName}</p>
        )}
      </PageHeader>

      <div
        className={cn(
          CONTAINER,
          "grid gap-x-16 gap-y-12 pt-10 sm:pt-12 lg:grid-cols-[minmax(0,1fr)_21rem]"
        )}
      >
        <article className="flex flex-col gap-10">
          {(store.avatarUrl || teacher.bio) && (
            <div className="flex flex-col gap-6 sm:flex-row">
              {store.avatarUrl && (
                <Avatar className="size-24 sm:size-28">
                  <AvatarImage src={store.avatarUrl} alt="" />
                </Avatar>
              )}
              {teacher.bio && (
                <p className="max-w-[64ch] text-lg leading-relaxed whitespace-pre-line">
                  {teacher.bio}
                </p>
              )}
            </div>
          )}

          {expertise.length > 0 && (
            <section aria-labelledby="exams">
              <h2 id="exams" className="text-2xl font-bold tracking-[-0.01em]">
                Exams and subjects
              </h2>
              <ul className="mt-4 flex flex-wrap gap-2">
                {expertise.map((e) => (
                  <li
                    key={e}
                    className="rounded-md bg-accent px-3 py-1.5 text-base font-medium text-accent-foreground"
                  >
                    {e}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </article>

        <aside className="flex flex-col gap-6 self-start lg:sticky lg:top-24">
          {!ratings && followCard}
          {facts.length > 0 && (
            <dl className="flex flex-col divide-y rounded-lg border">
              {facts.map((f) => (
                <div key={f.label} className="flex flex-col gap-0.5 px-5 py-4">
                  <dt className="text-[0.9375rem] text-muted-foreground">
                    {f.label}
                  </dt>
                  <dd className="text-lg leading-snug font-semibold">
                    {f.value}
                  </dd>
                </div>
              ))}
            </dl>
          )}

          <section
            aria-labelledby="contact"
            className="flex flex-col gap-4 rounded-lg border p-5"
          >
            <h2 id="contact" className="text-2xl font-bold tracking-[-0.01em]">
              Get in touch
            </h2>
            {contact.length > 0 && <ContactList links={contact} />}
            <Link
              href="/contact"
              className="w-fit rounded-sm font-semibold text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/40"
            >
              Contact page
            </Link>
            {socials.length > 0 && (
              <div className="flex flex-col gap-2 border-t border-border pt-4">
                <h3 className="text-base font-semibold">On social media</h3>
                <ul className="flex flex-wrap gap-x-4 gap-y-1.5">
                  {socials.map((s) => (
                    <li key={s.network}>
                      <a
                        href={s.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-sm text-base font-medium text-primary outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/40"
                      >
                        {s.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        </aside>
      </div>

      {ratings && (
        <div className={cn(CONTAINER, "pt-12")}>
          <RatingBento
            average={ratings.average}
            count={ratings.count}
            reviews={reviews.length >= MIN_RATINGS ? reviews : []}
            testsOnly={summaryOf(profile.tests)?.count !== ratings.count}
            quotes={quotesFrom(reviews)}
            follow={followCard}
            products={{
              value: items.length,
              label: new Intl.ListFormat("en-GB").format(
                shelves.map((s) => s.label.toLowerCase())
              ),
            }}
            storeName={store.name}
          />
        </div>
      )}
    </>
  )
}
