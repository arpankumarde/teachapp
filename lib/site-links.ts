import {
  isAlwaysShown,
  type Appearance,
  type Destination,
  type FooterColumnId,
} from "./appearance"
import { SECTIONS, freeShelvesOf, itemsOf, type Profile } from "./catalog"
import type { StorePage } from "./policies"
import { postTypes, type PostType } from "./post-types"
import type { PostSummary } from "./posts"

// Every page of a store its menu or footer can link to. The ids are the ones Testkart's
// helpers/storeAppearance.tsx saves.

type Contents = {
  profile: Profile | null
  posts: PostSummary[]
  ownTypes: PostType[] | undefined
  hasEvents: boolean
}

function always(id: string, label: string, href: string): Destination {
  return { id, label, href, hasContent: true, byDefault: true }
}

export function browseDestinations({
  profile,
  posts,
  ownTypes,
  hasEvents,
}: Contents): Destination[] {
  const optional = { byDefault: false, hasContent: true }
  return [
    ...SECTIONS.map(({ kind, label, path }) => ({
      id: path,
      label,
      href: `/${path}`,
      hasContent: !!profile && itemsOf(profile, kind).length > 0,
      byDefault: true,
    })),
    {
      id: "free",
      label: "Free",
      href: "/free",
      hasContent: !!profile && freeShelvesOf(profile).length > 0,
      byDefault: true,
    },
    ...postTypes(ownTypes).map(({ slug, label }) => ({
      id: `type:${slug}`,
      label,
      href: `/${slug}`,
      hasContent: posts.some((p) => p.type === slug),
      byDefault: true,
    })),
    {
      id: "posts",
      label: "All posts",
      href: "/posts",
      hasContent: posts.length > 0,
      byDefault: false,
    },
    {
      id: "events",
      label: "Events",
      href: "/events",
      hasContent: hasEvents,
      byDefault: false,
    },
    { id: "home", label: "Home", href: "/", ...optional },
    { id: "about", label: "About", href: "/about", ...optional },
    { id: "contact", label: "Contact", href: "/contact", ...optional },
  ]
}

// The page the website opens on, when the teacher chose another than its home page. An empty page is
// only opened if the menu shows it all the time.
export function landingPath(
  destinations: Destination[],
  appearance: Appearance
): string | null {
  const id = appearance.nav?.home
  const page = destinations.find((d) => d.id === id)
  if (!page || page.href === "/") return null
  return page.hasContent || isAlwaysShown(appearance, page.id)
    ? page.href
    : null
}

export function footerDestinations(
  browse: Destination[],
  pages: StorePage[],
  signedIn: boolean
): Record<FooterColumnId, Destination[]> {
  return {
    browse,
    account: [
      always("dashboard", "My dashboard", "/learn"),
      always("orders", "Orders and receipts", "/learn/orders"),
      ...(signedIn ? [] : [always("login", "Sign in", "/login")]),
    ],
    info: [
      always("about", "About", "/about"),
      always("contact", "Contact", "/contact"),
      ...pages.map((p) => always(`page:${p.kind}`, p.title, p.path)),
    ],
  }
}
