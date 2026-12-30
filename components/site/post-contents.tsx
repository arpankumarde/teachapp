"use client"

import { useEffect, useRef, useState } from "react"
import type { Section } from "@/lib/rich-text"
import { cn } from "@/lib/utils"

// How far below the top of the window a heading counts as being read. Clears the sticky header.
const READING_LINE = 160

// Links to the sections of a post, marking the one on screen.
export function PostContents({
  sections,
  className,
}: {
  sections: Section[]
  className?: string
}) {
  const [current, setCurrent] = useState<string | null>(null)
  const list = useRef<HTMLOListElement>(null)

  useEffect(() => {
    function update() {
      let reached: string | null = null
      for (const { id } of sections) {
        const top = document.getElementById(id)?.getBoundingClientRect().top
        if (top === undefined || top > READING_LINE) break
        reached = id
      }
      setCurrent(reached)
    }
    update()
    window.addEventListener("scroll", update, { passive: true })
    return () => window.removeEventListener("scroll", update)
  }, [sections])

  // Keeps the marked link in view when the list itself scrolls, without moving the page.
  useEffect(() => {
    const box = list.current
    const link = box?.querySelector<HTMLElement>("[aria-current]")
    if (!box || !link) return
    const offset =
      link.getBoundingClientRect().top - box.getBoundingClientRect().top
    if (offset < 0 || offset + link.offsetHeight > box.clientHeight)
      box.scrollTop += offset - box.clientHeight / 3
  }, [current])

  return (
    <ol ref={list} className={cn("relative flex flex-col text-sm", className)}>
      {sections.map(({ id, text }) => (
        <li key={id}>
          <a
            href={`#${id}`}
            aria-current={id === current ? "location" : undefined}
            className="block border-s-2 py-1.5 ps-3 leading-snug wrap-anywhere text-muted-foreground outline-none hover:text-primary focus-visible:bg-accent aria-[current]:border-primary aria-[current]:font-semibold aria-[current]:text-primary"
          >
            {text}
          </a>
        </li>
      ))}
    </ol>
  )
}
