import type { MetadataRoute } from "next"
import { getStore } from "@/lib/store"

// Per host: each store names its own sitemap (PLAN.md decision 16).
export default async function robots(): Promise<MetadataRoute.Robots> {
  const store = await getStore()
  if (!store) return { rules: { userAgent: "*", disallow: "/" } }
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/login",
        "/library",
        "/learn",
        "/dashboard",
        "/api",
        "/cart",
        "/checkout",
      ],
    },
    sitemap: `${store.origin}/sitemap.xml`,
  }
}
