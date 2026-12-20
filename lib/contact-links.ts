import type { Contact } from "./store-resolve"

export type ContactLink = {
  kind: "email" | "phone" | "whatsapp" | "website"
  label: string
  value: string
  href: string
}

export function safeUrl(raw: string | null | undefined) {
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

function telUrl(raw: string) {
  return `tel:${raw.trim().startsWith("+") ? "+" : ""}${digits(raw)}`
}

function whatsappUrl(raw: string) {
  const d = digits(raw)
  return `https://wa.me/${d.length === 10 ? `91${d}` : d}`
}

export function contactLinks(
  contact: Partial<Pick<Contact, "email" | "phone" | "whatsapp" | "website">>
): ContactLink[] {
  const { email, phone, whatsapp } = contact
  const website = safeUrl(contact.website)
  const links: ContactLink[] = []
  if (email)
    links.push({
      kind: "email",
      label: "Email",
      value: email,
      href: `mailto:${email}`,
    })
  if (phone)
    links.push({
      kind: "phone",
      label: "Phone",
      value: phone,
      href: telUrl(phone),
    })
  if (whatsapp)
    links.push({
      kind: "whatsapp",
      label: "WhatsApp",
      value: whatsapp,
      href: whatsappUrl(whatsapp),
    })
  if (website)
    links.push({
      kind: "website",
      label: "Website",
      value: (website.host + website.pathname)
        .replace(/^www\./, "")
        .replace(/\/$/, ""),
      href: website.toString(),
    })
  return links
}
