import { notFound } from "next/navigation"
import { BuyButton } from "@/components/buy-button"
import { AspectRatio } from "@/components/ui/aspect-ratio"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  effectivePrice,
  getTenantItem,
  KINDS,
  rupees,
  type Kind,
} from "@/lib/catalog"

export default async function ItemPage({
  params,
}: PageProps<"/[kind]/[slug]">) {
  const { kind, slug } = await params
  if (!KINDS.includes(kind as Kind)) notFound()

  const { item } = await getTenantItem(kind as Kind, decodeURIComponent(slug))
  const price = effectivePrice(item)
  const listPrice = item.originalPrice ?? item.price
  const image = item.thumbnailImageUrl || item.thumbnailUrl

  return (
    <Card className="max-w-2xl">
      {image && (
        <AspectRatio ratio={16 / 9}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={image} alt="" className="size-full object-cover" />
        </AspectRatio>
      )}
      <CardHeader>
        <CardTitle className="text-2xl">{item.title}</CardTitle>
        {item.startTime && (
          <CardDescription>
            Starts {new Date(item.startTime).toLocaleString("en-IN")}
          </CardDescription>
        )}
        {item.itemCount != null && (
          <CardDescription>{item.itemCount} items included</CardDescription>
        )}
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="flex items-center gap-2">
          <Badge variant={price === 0 ? "secondary" : "default"}>
            {rupees(price)}
          </Badge>
          {listPrice > price && (
            <span className="text-sm text-muted-foreground line-through">
              {rupees(listPrice)}
            </span>
          )}
        </div>
        <BuyButton
          kind={kind}
          slug={item.slug}
          label={price === 0 ? "Get for free" : "Buy now"}
        />
        {item.description && (
          <p className="text-sm whitespace-pre-line">{item.description}</p>
        )}
      </CardContent>
    </Card>
  )
}
