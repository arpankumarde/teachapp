import { Globe, Mail, MessageCircle, Phone } from "lucide-react"
import type { ContactLink } from "@/lib/contact-links"
import { cn } from "@/lib/utils"

const ICONS = {
  email: Mail,
  phone: Phone,
  whatsapp: MessageCircle,
  website: Globe,
}

export function ContactList({
  links,
  tiles = false,
}: {
  links: ContactLink[]
  // Icons on tiles, for a list that sits on the test series paper colour.
  tiles?: boolean
}) {
  return (
    <ul className={cn("flex flex-col", tiles ? "gap-4" : "gap-3")}>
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
              {tiles ? (
                <span className="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-lg bg-background text-paper-test-ink">
                  <Icon className="size-4.5" aria-hidden />
                </span>
              ) : (
                <Icon
                  className="mt-1 size-4 shrink-0 text-primary"
                  aria-hidden
                />
              )}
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
