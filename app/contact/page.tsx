import { Clock } from "lucide-react"
import type { Metadata } from "next"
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

const DETAIL = "flex flex-col gap-4 px-5 py-6 sm:px-10 sm:py-8"
const DETAIL_HEADING = "text-xl font-bold tracking-[-0.01em]"

export default async function ContactPage() {
  const [store, user] = await Promise.all([requireStore(), getUser()])
  const { contact } = store
  const links = contactLinks(contact)
  const officer = contact.grievance
  const business = [contact.businessName, contact.address].filter(Boolean)

  return (
    <div className={cn(CONTAINER, "flex flex-col gap-4 pt-4 sm:gap-6 sm:pt-8")}>
      <div className="grid overflow-hidden rounded-3xl border bg-card lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
        <div className="relative isolate flex flex-col justify-between gap-7 overflow-hidden bg-paper-test px-5 py-6 sm:px-10 sm:py-9 lg:gap-10 lg:py-12">
          <span
            aria-hidden
            className="absolute -top-20 -right-16 -z-10 size-60 rounded-[46%_54%_60%_40%] bg-background/40"
          />
          <div>
            <h1 className="text-[clamp(1.75rem,3.6vw,2.75rem)] leading-[1.1] font-bold tracking-[-0.02em] text-balance wrap-anywhere">
              Contact {store.name}
            </h1>
            <p className="mt-2 max-w-md text-base leading-relaxed text-pretty sm:mt-3 sm:text-lg">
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

        <div className="flex flex-col px-5 py-6 sm:px-10 sm:py-9 lg:py-12">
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

      {(officer || business.length > 0) && (
        <div className="grid divide-y rounded-3xl border bg-card md:auto-cols-fr md:grid-flow-col md:divide-x md:divide-y-0">
          {officer && (
            <section aria-labelledby="grievance" className={DETAIL}>
              <div className="flex flex-col gap-1">
                <h2 id="grievance" className={DETAIL_HEADING}>
                  Grievance officer
                </h2>
                <p className="text-muted-foreground">
                  Handles complaints about this store.
                </p>
              </div>
              <div>
                <p className="font-semibold">{officer.name}</p>
                {officer.role && <p>{officer.role}</p>}
              </div>
              <ContactList
                links={contactLinks({
                  email: officer.email,
                  phone: officer.phone,
                })}
              />
            </section>
          )}
          {business.length > 0 && (
            <section aria-labelledby="business" className={DETAIL}>
              <h2 id="business" className={DETAIL_HEADING}>
                Business details
              </h2>
              <address className="leading-relaxed whitespace-pre-line not-italic">
                {business.join("\n")}
              </address>
            </section>
          )}
        </div>
      )}
    </div>
  )
}
