import type { Metadata } from "next"
import { ContactForm } from "@/components/site/contact-form"
import { ContactList } from "@/components/site/contact-list"
import { PageHeader } from "@/components/site/page-header"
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

const HEADING = "text-2xl font-bold tracking-[-0.01em]"

export default async function ContactPage() {
  const [store, user] = await Promise.all([requireStore(), getUser()])
  const { contact } = store
  const links = contactLinks(contact)
  const officer = contact.grievance

  return (
    <>
      <PageHeader title={`Contact ${store.name}`} tone="test" />

      <div
        className={cn(
          CONTAINER,
          "grid gap-x-16 gap-y-12 pt-10 sm:pt-12 lg:grid-cols-[minmax(0,1fr)_21rem]"
        )}
      >
        <section aria-labelledby="message" className="flex max-w-2xl flex-col">
          <h2 id="message" className={cn(HEADING, "mb-5")}>
            Send a message
          </h2>
          <ContactForm
            storeName={store.name}
            name={
              isPlaceholderName(user?.displayName)
                ? ""
                : (user?.displayName ?? "")
            }
            email={user?.email ?? ""}
          />
        </section>

        <aside className="flex flex-col gap-6 self-start">
          {(links.length > 0 || contact.hours) && (
            <section
              aria-labelledby="support"
              className="flex flex-col gap-4 rounded-lg border p-5"
            >
              <h2 id="support" className={HEADING}>
                Support
              </h2>
              {links.length > 0 && <ContactList links={links} />}
              {contact.hours && <p>{contact.hours}</p>}
            </section>
          )}

          {officer && (
            <section
              aria-labelledby="grievance"
              className="flex flex-col gap-4 rounded-lg border p-5"
            >
              <div className="flex flex-col gap-1">
                <h2 id="grievance" className={HEADING}>
                  Grievance officer
                </h2>
                <p>Handles complaints about this store.</p>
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

          {(contact.businessName || contact.address) && (
            <section
              aria-labelledby="business"
              className="flex flex-col gap-2 rounded-lg border p-5"
            >
              <h2 id="business" className={HEADING}>
                Business details
              </h2>
              <address className="whitespace-pre-line not-italic">
                {[contact.businessName, contact.address]
                  .filter(Boolean)
                  .join("\n")}
              </address>
            </section>
          )}
        </aside>
      </div>
    </>
  )
}
