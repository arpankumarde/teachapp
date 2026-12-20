import { Globe, Mail, MessageCircle, Phone } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"
import { JsonLd } from "@/components/site/json-ld"
import { CONTAINER } from "@/components/site/shell"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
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
      label: NETWORKS[key as SocialNetwork] ?? key,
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
      value: (website.host + website.pathname).replace(/^www\./, "").replace(/\/$/, ""),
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
    <div className={cn(CONTAINER, "pt-10 sm:pt-14")}>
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

      <div className="grid gap-x-16 gap-y-12 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <article>
          <div className="flex items-center gap-4">
            <Avatar className="size-16 outline outline-border">
              {store.avatarUrl && <AvatarImage src={store.avatarUrl} alt="" />}
              <AvatarFallback className="bg-primary font-display text-2xl text-primary-foreground">
                {store.name.slice(0, 1)}
              </AvatarFallback>
            </Avatar>
            {store.displayName !== store.name && (
              <p className="text-lg font-medium text-foreground/75">
                {store.displayName}
              </p>
            )}
          </div>
          <h1 className="mt-6 text-[clamp(1.875rem,4vw,2.75rem)] leading-tight font-bold tracking-tight text-balance">
            About {store.name}
          </h1>
          {store.tagline && (
            <p className="mt-4 max-w-2xl text-lg leading-relaxed text-pretty text-foreground/80">
              {store.tagline}
            </p>
          )}
          {teacher.bio && (
            <p className="mt-8 max-w-[68ch] text-[1.0625rem] leading-[1.75] whitespace-pre-line text-foreground/85">
              {teacher.bio}
            </p>
          )}

          {expertise.length > 0 && (
            <section aria-labelledby="exams" className="mt-12">
              <h2 id="exams" className="text-lg font-semibold">
                Exams and subjects
              </h2>
              <ul className="mt-4 flex flex-wrap gap-2">
                {expertise.map((e) => (
                  <li
                    key={e}
                    className="rounded-full border px-3.5 py-1.5 text-[0.9375rem]"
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
            <dl className="flex flex-col divide-y rounded-2xl border">
              {facts.map((f) => (
                <div key={f.label} className="flex flex-col gap-0.5 px-5 py-4">
                  <dt className="text-sm text-foreground/70">{f.label}</dt>
                  <dd className="font-semibold">{f.value}</dd>
                </div>
              ))}
            </dl>
          )}

          <section
            aria-labelledby="contact"
            className="flex flex-col gap-4 rounded-2xl border bg-tint p-5"
          >
            <h2 id="contact" className="text-lg font-semibold">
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
                        <span className="text-sm text-foreground/70">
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
              <p className="text-[0.9375rem] text-foreground/80">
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
                <h3 className="text-sm font-semibold">Follow</h3>
                <ul className="flex flex-wrap gap-x-4 gap-y-1.5">
                  {socials.map((s) => (
                    <li key={s.key}>
                      <a
                        href={s.url.toString()}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-sm text-[0.9375rem] font-medium text-primary outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/40"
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
    </div>
  )
}
