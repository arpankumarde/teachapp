import {
  Clock,
  Mail,
  MapPin,
  Phone,
  Store,
  UserRound,
  type LucideIcon,
} from "lucide-react"
import type { Metadata } from "next"
import type { ReactNode } from "react"
import { ContactForm } from "@/components/site/contact-form"
import { ContactList } from "@/components/site/contact-list"
import { MessageArt } from "@/components/site/message-art"
import { CONTAINER } from "@/components/site/shell"
import { isPlaceholderName } from "@/lib/buyer-details"
import { contactLinks } from "@/lib/contact-links"
import { getUser } from "@/lib/session"
import { getStore, requireStore } from "@/lib/store"
import { cn } from "@/lib/utils"

export async function generateMetadata(): Promise<Metadata> {
  const store = await getStore()
  return {
    title: "Contact",
    description: store ? `How to reach ${store.name}.` : undefined,
    alternates: { canonical: "/contact" },
  }
}

// A row under the main panel, in the same two columns: what it is, then its details.
function DetailRow({
  id,
  title,
  lede,
  children,
}: {
  id: string
  title: string
  lede: string
  children: ReactNode
}) {
  return (
    <section
      aria-labelledby={id}
      className="grid gap-4 px-5 py-5 sm:px-10 sm:py-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] lg:items-center lg:gap-x-[3.85rem]"
    >
      <div>
        <h2 id={id} className="text-lg font-bold tracking-[-0.01em] sm:text-xl">
          {title}
        </h2>
        <p className="mt-1 text-[0.9375rem] text-pretty text-muted-foreground">
          {lede}
        </p>
      </div>
      <dl className="grid gap-4 sm:grid-cols-2 sm:gap-6">{children}</dl>
    </section>
  )
}

function Detail({
  icon: Icon,
  label,
  children,
}: {
  icon: LucideIcon
  label: string
  children: ReactNode
}) {
  return (
    <div className="flex min-w-0 items-start gap-3">
      <span className="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-lg bg-paper-test text-paper-test-ink">
        <Icon className="size-4.5" aria-hidden />
      </span>
      <div className="min-w-0">
        <dt className="text-[0.9375rem] text-muted-foreground">{label}</dt>
        <dd className="font-medium wrap-anywhere whitespace-pre-line">
          {children}
        </dd>
      </div>
    </div>
  )
}

const DETAIL_LINK =
  "rounded-sm outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/40"

export default async function ContactPage() {
  const [store, user] = await Promise.all([requireStore(), getUser()])
  const { contact } = store
  const links = contactLinks(contact)
  const officer = contact.grievance
  const [officerPhone] = contactLinks({ phone: officer?.phone ?? null })
  const { businessName, address } = contact

  return (
    <div className={cn(CONTAINER, "flex flex-col gap-4 pt-4 sm:gap-6 sm:pt-8")}>
      <div className="grid overflow-hidden rounded-3xl border bg-card lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
        <div className="relative isolate flex flex-col justify-between gap-5 overflow-hidden bg-paper-test px-5 py-5 sm:gap-7 sm:px-10 sm:py-9 lg:gap-10 lg:py-12">
          <span
            aria-hidden
            className="absolute -top-20 -right-16 -z-10 size-60 rounded-[46%_54%_60%_40%] bg-background/40"
          />
          <div>
            <h1 className="text-2xl leading-[1.1] font-bold tracking-[-0.02em] text-balance wrap-anywhere sm:text-[clamp(1.75rem,3.6vw,2.75rem)]">
              Contact {store.name}
            </h1>
            <p className="mt-2 max-w-md text-[0.9375rem] leading-relaxed text-pretty sm:mt-3 sm:text-lg">
              Ask about anything in the store, or get help with something you
              have bought.
            </p>
          </div>

          {(links.length > 0 || contact.hours) && (
            <section aria-label="Support" className="flex flex-col gap-4">
              {links.length > 0 && <ContactList links={links} tiles />}
              {contact.hours && (
                <p className="flex items-start gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-background text-paper-test-ink">
                    <Clock className="size-4.5" aria-hidden />
                  </span>
                  <span className="min-w-0 self-center whitespace-pre-line">
                    {contact.hours}
                  </span>
                </p>
              )}
            </section>
          )}

          {/* A longer list fills the panel by itself. */}
          {links.length <= 2 && (
            <MessageArt
              className={cn("hidden lg:block", links.length ? "w-44" : "w-64")}
            />
          )}
        </div>

        <div className="flex flex-col px-5 py-5 sm:px-10 sm:py-9 lg:py-12">
          <ContactForm
            storeName={store.name}
            name={
              isPlaceholderName(user?.displayName)
                ? ""
                : (user?.displayName ?? "")
            }
            email={user?.email ?? ""}
          />
        </div>
      </div>

      {(officer || businessName || address) && (
        <div className="divide-y rounded-3xl border bg-card">
          {(businessName || address) && (
            <DetailRow
              id="business"
              title="Business details"
              lede="Who runs this store."
            >
              {businessName && (
                <Detail icon={Store} label="Business name">
                  {businessName}
                </Detail>
              )}
              {address && (
                <Detail icon={MapPin} label="Address">
                  {address}
                </Detail>
              )}
            </DetailRow>
          )}
          {officer && (
            <DetailRow
              id="grievance"
              title="Grievance officer"
              lede="Handles complaints about this store."
            >
              <Detail icon={UserRound} label={officer.role || "Name"}>
                {officer.name}
              </Detail>
              {officer.email && (
                <Detail icon={Mail} label="Email">
                  <a href={`mailto:${officer.email}`} className={DETAIL_LINK}>
                    {officer.email}
                  </a>
                </Detail>
              )}
              {officerPhone && (
                <Detail icon={Phone} label="Phone">
                  <a href={officerPhone.href} className={DETAIL_LINK}>
                    {officerPhone.value}
                  </a>
                </Detail>
              )}
            </DetailRow>
          )}
        </div>
      )}
    </div>
  )
}
