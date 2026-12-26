import type { Metadata } from "next"
import { notFound, redirect } from "next/navigation"
import { Checkout, readCode } from "@/components/checkout/checkout"
import { effectivePrice, getStoreItem } from "@/lib/catalog"
import { fromSegments } from "@/lib/checkout"

export const metadata: Metadata = {
  title: "Checkout",
  robots: { index: false, follow: false },
}

export default async function CheckoutPage({
  params,
  searchParams,
}: PageProps<"/checkout/[kind]/[slug]">) {
  const { kind, slug } = await params
  const { code, plan } = await searchParams
  const from = fromSegments([
    kind,
    decodeURIComponent(slug),
    typeof plan === "string" ? plan : "",
  ])
  if (!from || from === "cart") notFound()
  const { item } = await getStoreItem(from.kind, from.slug)
  if (effectivePrice(item) === 0)
    redirect(`/${from.kind}/${encodeURIComponent(item.slug)}`)

  return (
    <Checkout
      from={from}
      title="Checkout"
      lines={[{ kind: from.kind, item, plan: from.plan }]}
      code={readCode(code)}
    />
  )
}
