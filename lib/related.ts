import { itemsOf, SECTIONS, type Profile } from "./catalog"
import { BUNDLE_KIND, readDetails } from "./details"
import {
  effectivePrice,
  learnersOf,
  listPrice,
  subjectsOf,
  type Item,
  type Kind,
} from "./product"

export type Pick = { item: Item; kind: Kind }

export type BundleOffer = {
  bundle: Item
  count: number
  worth: number
  saving: number
}

const BUNDLE_LOOKUPS = 12
const SIMILAR = 8

type BundleRow = { type?: string; slug?: string; id?: number; price?: number }

async function bundleItems(slug: string, teacherSlug: string) {
  try {
    const { items } = await readDetails("bundle", slug, teacherSlug)
    return Array.isArray(items) ? (items as BundleRow[]) : []
  } catch {
    return []
  }
}

// Bundles in this store that contain the item, biggest saving first.
export async function bundlesWith(
  profile: Profile,
  kind: Kind,
  item: Item,
  teacherSlug: string
): Promise<BundleOffer[]> {
  if (kind === "bundle") return []
  const bundles = (profile.bundles ?? []).slice(0, BUNDLE_LOOKUPS)
  const offers = await Promise.all(
    bundles.map(async (bundle) => {
      const rows = await bundleItems(bundle.slug, teacherSlug)
      const hit = rows.some(
        (r) =>
          BUNDLE_KIND[String(r.type)] === kind &&
          (r.slug === item.slug || r.id === item.id)
      )
      if (!hit) return null
      const worth = Math.max(
        listPrice(bundle),
        rows.reduce((n, r) => n + (Number(r.price) || 0), 0)
      )
      const price = effectivePrice(bundle)
      return {
        bundle,
        count: rows.length,
        worth,
        saving: worth > price ? Math.round(((worth - price) / worth) * 100) : 0,
      }
    })
  )
  return offers
    .filter((o): o is BundleOffer => o !== null)
    .sort((a, b) => b.saving - a.saving)
}

const STOP = new Set([
  "test",
  "tests",
  "series",
  "with",
  "from",
  "complete",
  "medium",
  "english",
  "telugu",
  "hindi",
  "the",
  "and",
  "for",
])

function words(title: string) {
  return new Set(
    title
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length >= 3 && !STOP.has(w))
  )
}

function score(a: Item, b: Item) {
  let s = 0
  const mine = words(a.title)
  let shared = 0
  for (const w of words(b.title)) if (mine.has(w)) shared++
  s += Math.min(shared, 5)
  if (a.examName && a.examName === b.examName) s += 4
  const subjects = new Set(subjectsOf(a).map((x) => x.toLowerCase()))
  for (const x of subjectsOf(b)) if (subjects.has(x.toLowerCase())) s += 2
  if (a.language && a.language === b.language) s += 1
  return s
}

// Close matches from every product type, so a test series can lead to notes or a bundle.
export function similarItems(
  profile: Profile,
  kind: Kind,
  item: Item,
  exclude: Set<string> = new Set()
): Pick[] {
  const candidates = SECTIONS.flatMap((s) =>
    itemsOf(profile, s.kind).map((i) => ({ item: i, kind: s.kind }))
  ).filter(
    (c) =>
      !(c.kind === kind && c.item.slug === item.slug) &&
      !exclude.has(`${c.kind}:${c.item.slug}`)
  )
  const ranked = candidates
    .map((c, order) => ({
      ...c,
      order,
      s: score(item, c.item) + (c.kind !== kind ? 0.5 : 0),
    }))
    .sort((a, b) => b.s - a.s || a.order - b.order)

  const picks: Pick[] = []
  const perKind = new Map<Kind, number>()
  const cap = Math.ceil(SIMILAR / 2)
  for (const c of ranked) {
    if (picks.length === SIMILAR) break
    const n = perKind.get(c.kind) ?? 0
    if (n >= cap) continue
    perKind.set(c.kind, n + 1)
    picks.push({ item: c.item, kind: c.kind })
  }
  return picks
}

// Products to show beside posts: those that share words with the text, such as the name of an exam,
// then the ones most students have.
export function productsFor(profile: Profile, text: string, count: number) {
  // Nearly every title has a year, which says nothing about its subject.
  const wanted = [...words(text)].filter((w) => !/^\d+$/.test(w))
  return SECTIONS.flatMap((s) =>
    itemsOf(profile, s.kind).map((item): Pick => ({ item, kind: s.kind }))
  )
    .map((pick) => {
      const own = words(`${pick.item.title} ${pick.item.examName ?? ""}`)
      return { pick, shared: wanted.filter((w) => own.has(w)).length }
    })
    .sort(
      (a, b) =>
        b.shared - a.shared || learnersOf(b.pick.item) - learnersOf(a.pick.item)
    )
    .slice(0, count)
    .map((p) => p.pick)
}
