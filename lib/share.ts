export type SharePlatform =
  "whatsapp" | "facebook" | "x" | "telegram" | "linkedin" | "email"

// The same three tags Testkart puts on shared links (helpers/shareLinks), with the
// store's own campaign so its shares can be told apart.
export function trackedShareUrl(url: string, from: SharePlatform | "copy") {
  const tagged = new URL(url)
  tagged.searchParams.set("utm_source", from === "copy" ? "copy_link" : from)
  tagged.searchParams.set(
    "utm_medium",
    from === "email" || from === "copy" ? from : "social"
  )
  tagged.searchParams.set("utm_campaign", "store_share")
  return tagged.toString()
}

// Facebook and LinkedIn take only the link and read the title and image from the page.
export function shareHref(
  platform: SharePlatform,
  pageUrl: string,
  title: string,
  message: string
) {
  const link = trackedShareUrl(pageUrl, platform)
  const url = encodeURIComponent(link)
  const text = encodeURIComponent(message)
  switch (platform) {
    case "whatsapp":
      return `https://wa.me/?text=${encodeURIComponent(`${message} ${link}`)}`
    case "facebook":
      return `https://www.facebook.com/sharer/sharer.php?u=${url}`
    case "x":
      return `https://x.com/intent/post?text=${text}&url=${url}`
    case "telegram":
      return `https://t.me/share/url?url=${url}&text=${text}`
    case "linkedin":
      return `https://www.linkedin.com/sharing/share-offsite/?url=${url}`
    case "email":
      return `mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(`${message}\n\n${link}`)}`
  }
}
