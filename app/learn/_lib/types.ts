export type Purchase = {
  purchaseId: number
  purchasedAt: string | null
  productId: number
  title: string
  thumbnailUrl: string | null
  allowDownload: boolean
  fileCount: number
}
