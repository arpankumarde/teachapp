import { ArrowRight } from "lucide-react"
import Link from "next/link"
import {
  BrandMark,
  currentYear,
  footerColumns,
  SOCIAL_ICONS,
  type SiteFooterProps,
} from "@/components/site/shell"
import { buttonVariants } from "@/components/ui/button"
import { poweredByUrl } from "@/lib/hosts"
import { cn } from "@/lib/utils"
import { cycleTone } from "./tones"

const LINK =
  "rounded-sm outline-none hover:text-white hover:underline focus-visible:ring-3 focus-visible:ring-footer-muted"

export function PlayfulFooter({
  brand,
  browse,
  policies,
  socials,
  host,
  signedIn,
}: SiteFooterProps) {
  const columns = footerColumns({ browse, policies, signedIn })
  return (
    <footer className="px-2 py-2 sm:px-4 sm:py-4">
      <div className="mx-auto max-w-7xl rounded-[1.75rem] bg-[#222429] px-5 py-8 text-white sm:rounded-[2rem] sm:px-10 sm:py-11">
        <div
          className={cn(
            "grid gap-x-10 gap-y-10 pb-9 sm:pb-11",
            columns.length === 3
              ? "lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1.85fr)] xl:gap-x-20"
              : "lg:grid-cols-2"
          )}
        >
          <div className="flex flex-col items-start gap-6">
            <div className="flex max-w-md flex-col gap-3">
              <BrandMark
                brand={brand}
                className="[&_[data-slot=avatar]]:ring-2 [&_[data-slot=avatar]]:ring-white [&>span:last-child]:font-heading [&>span:last-child]:font-extrabold"
              />
              {brand.tagline && (
                <p className="text-[0.9375rem] leading-relaxed text-pretty text-footer-muted">
                  {brand.tagline}
                </p>
              )}
            </div>
            {browse.length > 0 && (
              <Link
                href="/shop"
                className={cn(
                  buttonVariants({ size: "lg" }),
                  "h-12 px-6 text-base"
                )}
              >
                See everything in the store
                <ArrowRight aria-hidden />
              </Link>
            )}
            {socials.length > 0 && (
              <ul aria-label="Social links" className="flex flex-wrap gap-2.5">
                {socials.map(({ network, label, href }, n) => {
                  const Icon = SOCIAL_ICONS[network]
                  return (
                    <li key={network} className={cycleTone(n)}>
                      <a
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={label}
                        title={label}
                        className="flex size-11 items-center justify-center rounded-full bg-(--tone) text-(--tone-ink) transition-colors outline-none hover:bg-(--tone-pop) focus-visible:ring-3 focus-visible:ring-white"
                      >
                        <Icon className="size-5" aria-hidden />
                      </a>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>

          <div
            className={cn(
              "grid grid-cols-2 gap-x-6 gap-y-9 border-footer-line max-lg:border-t max-lg:pt-9",
              columns.length === 3 && "sm:grid-cols-3"
            )}
          >
            {columns.map((c, n) => (
              <nav
                key={c.title}
                aria-label={c.title}
                className={cn(
                  "text-[0.9375rem] text-footer-muted",
                  // The third column takes the whole second row on a phone.
                  n === 2 && "max-sm:col-span-2"
                )}
              >
                <h2 className="font-bold text-white">{c.title}</h2>
                <ul
                  className={cn(
                    "mt-4 grid gap-x-6 gap-y-3",
                    n === 2 && "max-sm:grid-cols-2"
                  )}
                >
                  {c.links.map((l) => (
                    <li key={l.href}>
                      <Link href={l.href} className={LINK}>
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-1 border-t border-footer-line pt-5 text-sm text-footer-muted sm:flex-row sm:justify-between">
          <p>
            &copy; {currentYear()} {brand.name}
          </p>
          <p>
            Powered by{" "}
            <a
              href={poweredByUrl(host)}
              target="_blank"
              rel="noopener"
              className={cn(LINK, "font-medium underline underline-offset-4")}
            >
              TeachApp
            </a>
          </p>
        </div>
      </div>
    </footer>
  )
}
