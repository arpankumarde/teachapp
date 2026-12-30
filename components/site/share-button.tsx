"use client"

import { Check, Copy, Mail, Share2 } from "lucide-react"
import { useId, useState, type ComponentType } from "react"
import {
  FaFacebookF,
  FaLinkedinIn,
  FaTelegram,
  FaWhatsapp,
  FaXTwitter,
} from "react-icons/fa6"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { shareHref, trackedShareUrl, type SharePlatform } from "@/lib/share"
import { cn } from "@/lib/utils"

const PLATFORMS: {
  id: SharePlatform
  label: string
  Icon: ComponentType<{ className?: string }>
}[] = [
  { id: "whatsapp", label: "WhatsApp", Icon: FaWhatsapp },
  { id: "telegram", label: "Telegram", Icon: FaTelegram },
  { id: "facebook", label: "Facebook", Icon: FaFacebookF },
  { id: "x", label: "X", Icon: FaXTwitter },
  { id: "linkedin", label: "LinkedIn", Icon: FaLinkedinIn },
  { id: "email", label: "Email", Icon: Mail },
]

export function ShareButton({
  url,
  title,
  // "this course", "these study notes"
  what,
  storeName,
  compact,
  className,
}: {
  url: string
  title: string
  what: string
  storeName: string
  // Only the icon on phones.
  compact?: boolean
  className?: string
}) {
  const inputId = useId()
  const [copy, setCopy] = useState<"idle" | "done" | "failed">("idle")
  const link = trackedShareUrl(url, "copy")
  const message = `Check out ${what} from ${storeName}: ${title}`

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(link)
      setCopy("done")
    } catch {
      setCopy("failed")
    }
  }

  return (
    <Dialog onOpenChange={() => setCopy("idle")}>
      <DialogTrigger
        render={
          <Button
            variant="outline"
            size="lg"
            className={cn(compact && "max-sm:size-9 max-sm:px-0", className)}
          />
        }
      >
        <Share2 aria-hidden />
        <span className={cn(compact && "max-sm:sr-only")}>Share</span>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Share {what}</DialogTitle>
          <DialogDescription>{title}</DialogDescription>
        </DialogHeader>
        <ul className="grid grid-cols-3 gap-2">
          {PLATFORMS.map(({ id, label, Icon }) => (
            <li key={id}>
              <a
                href={shareHref(id, url, title, message)}
                {...(id !== "email" && {
                  target: "_blank",
                  rel: "noopener noreferrer",
                })}
                className="flex flex-col items-center gap-2 rounded-lg border px-2 py-3 text-sm font-medium outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/40"
              >
                <Icon className="size-5" aria-hidden />
                {label}
              </a>
            </li>
          ))}
        </ul>
        <div className="flex flex-col gap-1.5">
          <label htmlFor={inputId} className="text-sm font-semibold">
            Or copy the link
          </label>
          <div className="flex gap-2">
            <Input
              id={inputId}
              value={link}
              readOnly
              onFocus={(e) => e.currentTarget.select()}
              className="min-w-0 flex-1"
            />
            <Button onClick={copyLink}>
              {copy === "done" ? <Check aria-hidden /> : <Copy aria-hidden />}
              {copy === "done" ? "Copied" : "Copy"}
            </Button>
          </div>
          <p role="status" className="text-sm text-muted-foreground">
            {copy === "done" && "Link copied."}
            {copy === "failed" &&
              "Could not copy. Select the link and copy it yourself."}
          </p>
        </div>
      </DialogContent>
    </Dialog>
  )
}
