import { GraduationCap, Languages, MapPin, Video } from "lucide-react"
import Link from "next/link"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Catalogue, type Shelf } from "@/components/site/catalogue"
import { CONTAINER } from "@/components/site/shell"
import { getTenantProfile, itemsOf, rupees, SECTIONS } from "@/lib/catalog"
import { getOfferings } from "@/lib/live-server"
import { cn } from "@/lib/utils"

function tidyPlace(place: string) {
  return place
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean)
    .join(", ")
}

export default async function Home() {
  const profile = await getTenantProfile()
  const { teacher } = profile
  const offerings = await getOfferings(teacher.slug)
  const live =
    offerings?.enabled && offerings.prices
      ? Math.min(offerings.prices.trialShort, offerings.prices.trialFull)
      : null
  const name = teacher.academyName || teacher.displayName

  const shelves: Shelf[] = SECTIONS.map(({ kind, label }) => ({
    kind,
    label,
    items: itemsOf(profile, kind),
  })).filter((s) => s.items.length > 0)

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

  const expertise = teacher.expertiseAreas?.filter(Boolean) ?? []

  return (
    <>
      <section className={cn(CONTAINER, "pt-12 pb-10 sm:pt-16")}>
        <div className="flex items-center gap-3">
          <Avatar className="size-12 ring-2 ring-background outline outline-border">
            {teacher.avatarUrl && (
              <AvatarImage src={teacher.avatarUrl} alt="" />
            )}
            <AvatarFallback className="bg-primary font-display text-lg text-primary-foreground">
              {name.slice(0, 1)}
            </AvatarFallback>
          </Avatar>
          {teacher.displayName !== name && (
            <p className="text-sm font-medium text-muted-foreground">
              {teacher.displayName}
            </p>
          )}
        </div>

        <h1 className="mt-6 font-display text-[clamp(3rem,9vw,6.5rem)] leading-[0.95] font-semibold tracking-tight text-balance">
          {name}
        </h1>

        {teacher.tagline && (
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-pretty text-foreground/80 sm:text-xl">
            {teacher.tagline}
          </p>
        )}

        {trust.length > 0 && (
          <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
            {trust.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-2">
                <Icon className="size-4 text-primary" aria-hidden />
                {text}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section id="catalogue" className={cn(CONTAINER, "scroll-mt-20")}>
        {shelves.length > 0 ? (
          <Catalogue shelves={shelves} />
        ) : (
          <div className="rounded-2xl border bg-tint px-6 py-14 text-center">
            <p className="font-display text-2xl font-semibold">
              New tests and courses are on the way
            </p>
            <p className="mt-2 text-muted-foreground">
              Follow this page and check back soon.
            </p>
          </div>
        )}
      </section>

      {live !== null && (
        <section className={cn(CONTAINER, "mt-16")}>
          <div className="flex flex-col gap-6 rounded-3xl bg-primary px-6 py-8 text-primary-foreground sm:flex-row sm:items-center sm:px-10 sm:py-10">
            <Video className="size-10 shrink-0 opacity-90" aria-hidden />
            <div className="flex flex-col gap-1 sm:me-auto">
              <h2 className="font-display text-2xl font-semibold sm:text-3xl">
                1:1 live classes with {teacher.displayName}
              </h2>
              <p className="text-primary-foreground/85">
                Trial classes from {rupees(live)}. Pick a slot that suits you.
              </p>
            </div>
            <Link
              href="/one-on-one"
              className="inline-flex h-12 w-fit shrink-0 items-center rounded-full bg-background px-6 text-base font-semibold text-primary outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-background/60"
            >
              Book a class
            </Link>
          </div>
        </section>
      )}

      {(teacher.bio || expertise.length > 0) && (
        <section
          aria-labelledby="about"
          data-flush
          className="mt-20 border-t bg-tint py-14"
        >
          <div
            className={cn(
              CONTAINER,
              "grid gap-10 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-16"
            )}
          >
            <div>
              <h2
                id="about"
                className="font-display text-3xl font-semibold sm:text-4xl"
              >
                About {name}
              </h2>
              {teacher.bio && (
                <p className="mt-6 max-w-[68ch] text-base leading-[1.7] whitespace-pre-line text-foreground/85">
                  {teacher.bio}
                </p>
              )}
            </div>
            {expertise.length > 0 && (
              <div className="flex flex-col gap-3 self-start rounded-2xl border bg-background p-6">
                <h3 className="font-semibold">Exams and subjects</h3>
                <ul className="flex flex-wrap gap-2">
                  {expertise.map((e) => (
                    <li
                      key={e}
                      className="rounded-full border px-3 py-1 text-sm"
                    >
                      {e}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </section>
      )}
    </>
  )
}
