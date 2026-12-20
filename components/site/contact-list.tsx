import { Globe, Mail, MessageCircle, Phone } from "lucide-react"
import type { ContactLink } from "@/lib/contact-links"

const ICONS = {
  email: Mail,
  phone: Phone,
  whatsapp: MessageCircle,
  website: Globe,
}

export function ContactList({ links }: { links: ContactLink[] }) {
  return (
    <ul className="flex flex-col gap-3">
      {links.map(({ kind, label, value, href }) => {
        const Icon = ICONS[kind]
        return (
          <li key={kind}>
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
        )
      })}
    </ul>
  )
}
