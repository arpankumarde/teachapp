"use client"

import { ClassicProductCard } from "@/components/themes/classic/product-card"
import { PlayfulProductCard } from "@/components/themes/playful/product-card"
import type { Item, Kind } from "@/lib/product"
import type { Theme } from "@/lib/theme"
import { useStoreTheme } from "./theme-context"

export type ProductCardProps = {
  item: Item
  kind: Kind
  // Its place in the row, for themes that vary the colour from card to card.
  n?: number
}

const CARDS: Record<Theme, React.ComponentType<ProductCardProps>> = {
  playful: PlayfulProductCard,
  classic: ClassicProductCard,
}

export function ProductCard(props: ProductCardProps) {
  const Card = CARDS[useStoreTheme()]
  return <Card {...props} />
}
