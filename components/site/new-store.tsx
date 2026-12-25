import type { LucideIcon } from "lucide-react"
import Link from "next/link"
import type { ReactNode } from "react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { buttonVariants } from "@/components/ui/button"
import type { SocialLink } from "@/lib/social-links"
import type { Store } from "@/lib/store"
import { cn } from "@/lib/utils"
import { CONTAINER, SOCIAL_ICONS } from "./shell"

// The home page of a store with nothing published yet: it introduces the teacher
// and offers ways to stay in touch, in place of the shelves and the About band.
export function NewStore({
  store,
  facts,
  subjects,
  intro,
  socials,
  follow,
}: {
  store: Store
  facts: { icon: LucideIcon; text: string }[]
  subjects: string[]
  intro: string
  socials: SocialLink[]
  follow: ReactNode
}) {
  return (
    <section
      aria-labelledby="store-heading"
      className={cn(
        CONTAINER,
        "grid gap-x-14 gap-y-10 pt-8 sm:pt-12 lg:grid-cols-[minmax(0,1fr)_23rem]"
      )}
    >
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:gap-6">
          <Avatar className="size-20 shrink-0 sm:size-28">
            {store.avatarUrl && <AvatarImage src={store.avatarUrl} alt="" />}
            <AvatarFallback className="bg-primary text-4xl font-semibold text-primary-foreground">
              {store.name.slice(0, 1)}
            </AvatarFallback>
          </Avatar>
          <div className="flex min-w-0 flex-col gap-2">
            <h1
              id="store-heading"
              className="text-[clamp(2rem,4.5vw,3rem)] leading-[1.1] font-bold tracking-[-0.02em] text-balance wrap-anywhere"
            >
              {store.name}
            </h1>
            {store.tagline && (
              <p className="text-lg leading-normal text-pretty sm:text-xl">
                {store.tagline}
              </p>
            )}
          </div>
        </div>

        {(store.displayName !== store.name || facts.length > 0) && (
          <ul className="flex flex-wrap gap-x-6 gap-y-2 text-base text-muted-foreground">
            {store.displayName !== store.name && (
              <li className="font-medium text-foreground">
                By {store.displayName}
              </li>
            )}
            {facts.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-2">
                <Icon className="size-4 shrink-0 text-primary" aria-hidden />
                {text}
              </li>
            ))}
          </ul>
        )}

        {intro && (
          <div className="flex flex-col items-start gap-3">
            <p className="max-w-[64ch] text-lg leading-relaxed text-pretty">
              {intro}
            </p>
            <Link
              href="/about"
              className="rounded-sm font-semibold text-primary outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/40"
            >
              More about {store.name}
            </Link>
          </div>
        )}

        {subjects.length > 0 && (
          <div className="flex flex-col gap-3">
            <h2 className="text-lg font-bold">Exams and subjects</h2>
            <ul className="flex flex-wrap gap-2">
              {subjects.map((s) => (
                <li
                  key={s}
                  className="rounded-md bg-accent px-3 py-1.5 text-base font-medium text-accent-foreground"
                >
                  {s}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <aside className="flex flex-col gap-4 self-start">
        <div className="flex flex-col items-start gap-3 rounded-2xl border p-5 sm:p-6">
          <h2 className="text-2xl leading-snug font-bold tracking-[-0.01em] text-balance">
            New tests and courses are on the way
          </h2>
          <p className="text-pretty text-muted-foreground">
            Want to know what is coming, or need help with an exam? Send a
            message.
          </p>
          <Link
            href="/contact"
            className={cn(
              buttonVariants({ variant: "outline", size: "lg" }),
              "mt-1"
            )}
          >
            Send a message
          </Link>
          {socials.length > 0 && (
            <ul
              aria-label="Social links"
              className="mt-2 flex w-full flex-wrap gap-x-5 gap-y-2 border-t pt-4"
            >
              {socials.map(({ network, label, href }) => {
                const Icon = SOCIAL_ICONS[network]
                return (
                  <li key={network}>
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 rounded-sm py-1 font-medium text-primary outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/40"
                    >
                      <Icon className="size-4 shrink-0" aria-hidden />
                      {label}
                    </a>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
        {follow}
      </aside>
    </section>
  )
}
