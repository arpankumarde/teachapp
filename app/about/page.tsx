import { Globe, Mail, MessageCircle, Phone } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"
import { JsonLd } from "@/components/site/json-ld"
import { PageHeader } from "@/components/site/page-header"
import { CONTAINER } from "@/components/site/shell"
import { Avatar, AvatarImage } from "@/components/ui/avatar"
import { getStoreProfile, type SocialNetwork } from "@/lib/catalog"
import { getStorePolicies } from "@/lib/policies"
import { cn } from "@/lib/utils"

const NETWORKS: Record<SocialNetwork, string> = {
  youtube: "YouTube",
  instagram: "Instagram",
  facebook: "Facebook",
  twitter: "X (Twitter)",
  linkedin: "LinkedIn",
}

function networkName(key: string) {
  return (
    NETWORKS[key as SocialNetwork] ?? key.charAt(0).toUpperCase() + key.slice(1)
  )
}

function safeUrl(raw: string | null | undefined) {
  if (!raw?.trim()) return null
  try {
    const url = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`)
    return url.protocol === "https:" || url.protocol === "http:" ? url : null
  } catch {
    return null
  }
}

function digits(raw: string) {
  return raw.replace(/\D/g, "")
}

function whatsappUrl(raw: string) {
  const d = digits(raw)
  return `https://wa.me/${d.length === 10 ? `91${d}` : d}`
}

export async function generateMetadata(): Promise<Metadata> {
  const { store, teacher } = await getStoreProfile()
  return {
    title: "About and contact",
    description:
      teacher.tagline ?? `About ${store.name}, and how to get in touch.`,
    alternates: { canonical: "/about" },
  }
}

export default async function AboutPage() {
  const { store, teacher } = await getStoreProfile()
  const policies = await getStorePolicies(store.id)
  const website = safeUrl(store.contact.website ?? teacher.websiteUrl)
  const socials = Object.entries(teacher.socialLinks ?? {})
    .map(([key, value]) => ({
      key,
      label: networkName(key),
      url: safeUrl(value),
    }))
    .filter((s): s is { key: string; label: string; url: URL } => !!s.url)

  const contact = [
    store.contact.email && {
      icon: Mail,
      label: "Email",
      value: store.contact.email,
      href: `mailto:${store.contact.email}`,
    },
    store.contact.phone && {
      icon: Phone,
      label: "Phone",
      value: store.contact.phone,
      href: `tel:${digits(store.contact.phone)}`,
    },
    store.contact.whatsapp && {
      icon: MessageCircle,
      label: "WhatsApp",
      value: store.contact.whatsapp,
      href: whatsappUrl(store.contact.whatsapp),
    },
    website && {
      icon: Globe,
      label: "Website",
      value: (website.host + website.pathname)
        .replace(/^www\./, "")
        .replace(/\/$/, ""),
      href: website.toString(),
    },
  ].filter((c) => !!c)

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
          sameAs: socials.map((s) => s.url.toString()),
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
            {contact.length > 0 ? (
              <ul className="flex flex-col gap-3">
                {contact.map(({ icon: Icon, label, value, href }) => (
                  <li key={label}>
                    <a
                      href={href}
                      {...(href.startsWith("http")
                        ? { target: "_blank", rel: "noopener noreferrer" }
                        : {})}
                      className="group flex items-start gap-3 rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/40"
                    >
                      <Icon
                        className="mt-1 size-4 shrink-0 text-primary"
                        aria-hidden
                      />
                      <span className="flex min-w-0 flex-col">
                        <span className="text-[0.9375rem] text-muted-foreground">
                          {label}
                        </span>
                        <span className="font-medium break-words group-hover:underline">
                          {value}
                        </span>
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-base leading-normal">
                For questions about a test or course, sign in and open it from
                your dashboard.
                {policies.refunds && (
                  <>
                    {" "}
                    For payments and refunds, see the{" "}
                    <Link
                      href="/refunds"
                      className="font-semibold text-primary underline-offset-4 hover:underline"
                    >
                      refund policy
                    </Link>
                    .
                  </>
                )}
              </p>
            )}
            {socials.length > 0 && (
              <div className="flex flex-col gap-2 border-t border-border pt-4">
                <h3 className="text-base font-semibold">Follow</h3>
                <ul className="flex flex-wrap gap-x-4 gap-y-1.5">
                  {socials.map((s) => (
                    <li key={s.key}>
                      <a
                        href={s.url.toString()}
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
    </>
  )
}
