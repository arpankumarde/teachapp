import type { Profile, SocialNetwork } from "./catalog"

export type SocialLink = { network: SocialNetwork; label: string; href: string }

const NETWORKS: { network: SocialNetwork; label: string }[] = [
  { network: "youtube", label: "YouTube" },
  { network: "instagram", label: "Instagram" },
  { network: "telegram", label: "Telegram" },
  { network: "facebook", label: "Facebook" },
  { network: "twitter", label: "X (Twitter)" },
  { network: "linkedin", label: "LinkedIn" },
]

const HANDLE_URL: Partial<Record<SocialNetwork, string>> = {
  youtube: "https://www.youtube.com/@",
  instagram: "https://www.instagram.com/",
  twitter: "https://x.com/",
  telegram: "https://t.me/",
}

// Teachers type these freely. Same rules as Testkart: links and "@handle" work,
// placeholders such as "NA" or "-" are left out.
function socialUrl(network: SocialNetwork, value: unknown) {
  if (typeof value !== "string") return null
  const raw = value.trim()
  const handle = raw.match(/^@([A-Za-z0-9_.]{2,64})$/)
  if (handle) {
    const base = HANDLE_URL[network]
    return base ? base + handle[1] : null
  }
  if (!raw || /\s/.test(raw)) return null
  const hasScheme = /^[a-z][a-z\d+.-]*:/i.test(raw)
  if (!hasScheme && !/^[^/]+\.[a-z]{2,}(\/|$)/i.test(raw)) return null
  try {
    const url = new URL(hasScheme ? raw : `https://${raw}`)
    if (url.protocol !== "https:" && url.protocol !== "http:") return null
    return /^[^.]+(\.[^.]+)+$/.test(url.hostname) ? url.toString() : null
  } catch {
    return null
  }
}

export function socialLinks(
  links: Profile["teacher"]["socialLinks"]
): SocialLink[] {
  return NETWORKS.flatMap(({ network, label }) => {
    const href = socialUrl(network, links?.[network])
    return href ? [{ network, label, href }] : []
  })
}
