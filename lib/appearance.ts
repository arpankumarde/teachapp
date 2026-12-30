// How a teacher chose to present the store: the layout of posts, the menu and the footer. Pure.
//
// Testkart's helpers/storeAppearance.tsx checks and saves it in stores.branding and arranges links by
// the same rules for its preview; change both sides together. Anything unreadable counts as not
// chosen, so a store always draws.

export const POST_LAYOUTS = ["list", "cards", "comfortable"] as const
export type PostLayout = (typeof POST_LAYOUTS)[number]
export const DEFAULT_POST_LAYOUT: PostLayout = "cards"

// auto: only while there is something behind it. always: also when its page is empty.
type LinkShow = "auto" | "always" | "hidden"
type SavedLink = { id: string; label?: string; show: LinkShow; href?: string }

const FOOTER_COLUMNS = ["browse", "account", "info"] as const
export type FooterColumnId = (typeof FOOTER_COLUMNS)[number]

const COLUMN_TITLES: Record<FooterColumnId, string> = {
  browse: "Browse",
  account: "Your account",
  info: "Information",
}

type SavedColumn = {
  id: FooterColumnId
  title?: string
  hidden: boolean
  items: SavedLink[]
}

export type Appearance = {
  postLayout: PostLayout
  nav: { items: SavedLink[]; home: string | null } | null
  footer: {
    columns: SavedColumn[]
    showTagline: boolean
    showSocials: boolean
  } | null
}

export const DEFAULT_APPEARANCE: Appearance = {
  postLayout: DEFAULT_POST_LAYOUT,
  nav: null,
  footer: null,
}

type Raw = Record<string, unknown>
const isObject = (v: unknown): v is Raw =>
  !!v && typeof v === "object" && !Array.isArray(v)

function text(v: unknown) {
  return typeof v === "string" && v.trim() ? v.trim().slice(0, 40) : undefined
}

// A path of this store or an https address, never javascript: or another scheme.
function address(v: unknown) {
  if (typeof v !== "string") return undefined
  if (/^\/(?![/\\])[^\s\\]*$/.test(v)) return v
  try {
    return new URL(v).protocol === "https:" ? v : undefined
  } catch {
    return undefined
  }
}

function linksOf(raw: unknown): SavedLink[] {
  if (!Array.isArray(raw)) return []
  return raw.slice(0, 60).flatMap((link): SavedLink[] => {
    if (!isObject(link) || typeof link.id !== "string") return []
    const { show } = link
    if (show !== "auto" && show !== "always" && show !== "hidden") return []
    return [
      { id: link.id, show, label: text(link.label), href: address(link.href) },
    ]
  })
}

export function appearanceOf(branding: unknown): Appearance {
  if (!isObject(branding)) return DEFAULT_APPEARANCE
  const { postLayout, nav, footer } = branding
  return {
    postLayout:
      POST_LAYOUTS.find((l) => l === postLayout) ?? DEFAULT_POST_LAYOUT,
    nav:
      isObject(nav) && Array.isArray(nav.items)
        ? {
            items: linksOf(nav.items),
            home: typeof nav.home === "string" ? nav.home : null,
          }
        : null,
    footer:
      isObject(footer) && Array.isArray(footer.columns)
        ? {
            columns: footer.columns.flatMap((c): SavedColumn[] => {
              const id = FOOTER_COLUMNS.find((one) => one === c?.id)
              return id
                ? [
                    {
                      id,
                      title: text(c.title),
                      hidden: c.hidden === true,
                      items: linksOf(c.items),
                    },
                  ]
                : []
            }),
            showTagline: footer.showTagline !== false,
            showSocials: footer.showSocials !== false,
          }
        : null,
  }
}

// A page the menu or footer can link to.
export type Destination = {
  id: string
  label: string
  href: string
  hasContent: boolean
  // Shown until the teacher says otherwise.
  byDefault: boolean
}

export type SiteLink = { id: string; label: string; href: string }

// The links to show, in the teacher's order. Links to things that are gone are dropped, and anything
// new since the menu was saved goes to the end.
export function shownLinks(
  destinations: Destination[],
  saved: SavedLink[] | undefined
): SiteLink[] {
  const left = new Map(destinations.map((d) => [d.id, d]))
  const chosen = (saved ?? []).flatMap((link): SiteLink[] => {
    if (link.id.startsWith("link:"))
      return link.label && link.href && link.show !== "hidden"
        ? [{ id: link.id, label: link.label, href: link.href }]
        : []
    const found = left.get(link.id)
    if (!found) return []
    left.delete(link.id)
    const shown =
      link.show === "always" || (link.show === "auto" && found.hasContent)
    return shown
      ? [{ id: found.id, label: link.label ?? found.label, href: found.href }]
      : []
  })
  const rest = [...left.values()].filter((d) => d.byDefault && d.hasContent)
  return [
    ...chosen,
    ...rest.map(({ id, label, href }) => ({ id, label, href })),
  ]
}

export type FooterColumn = {
  id: FooterColumnId
  title: string
  links: SiteLink[]
}

// Until the footer is saved, its first column repeats the menu.
export function shownColumns(
  destinations: Record<FooterColumnId, Destination[]>,
  { nav, footer }: Pick<Appearance, "nav" | "footer">
): FooterColumn[] {
  const saved = footer?.columns ?? []
  const order = [...new Set([...saved.map((c) => c.id), ...FOOTER_COLUMNS])]
  return order.flatMap((id) => {
    const column = saved.find((c) => c.id === id)
    if (column?.hidden) return []
    const links = shownLinks(
      destinations[id],
      column?.items ?? (id === "browse" ? nav?.items : undefined)
    )
    return links.length
      ? [{ id, title: column?.title ?? COLUMN_TITLES[id], links }]
      : []
  })
}

// Whether the teacher asked for this link even while its page is empty.
export function isAlwaysShown({ nav, footer }: Appearance, id: string) {
  return [
    ...(nav?.items ?? []),
    ...(footer?.columns ?? []).flatMap((c) => (c.hidden ? [] : c.items)),
  ].some((link) => link.id === id && link.show === "always")
}
