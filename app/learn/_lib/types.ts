export type Purchase = {
  purchaseId: number
  purchasedAt: string | null
  productId: number
  title: string
  thumbnailUrl: string | null
  allowDownload: boolean
  // The student's request to download notes that are read online only.
  downloadRequestStatus: "pending" | "approved" | "declined" | null
  fileCount: number
  slug: string
  accessExpiresAt: string | null
  hasReviewed: boolean
  reviewRating: number | null
  reviewText: string | null
}
