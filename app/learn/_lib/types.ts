export type Purchase = {
  purchaseId: number
  purchasedAt: string | null
  productId: number
  title: string
  thumbnailUrl: string | null
  allowDownload: boolean
  fileCount: number
  slug: string
  accessExpiresAt: string | null
  hasReviewed: boolean
  reviewRating: number | null
  reviewText: string | null
}
