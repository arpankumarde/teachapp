import { notFound } from "next/navigation"
import { flags } from "@/lib/flags"

export default function OneOnOneGate({
  children,
}: {
  children: React.ReactNode
}) {
  if (!flags.oneOnOne) notFound()
  return children
}
