import Link from "next/link"
import { buttonVariants } from "@/components/ui/button"

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center px-6 py-16">
      <p className="font-display text-7xl font-semibold text-primary">404</p>
      <h1 className="mt-4 font-display text-3xl font-semibold">
        This page is not here
      </h1>
      <p className="mt-3 text-muted-foreground">
        The link may be old, or this address is not linked to a teacher site
        yet. Check the address, or start again from the home page.
      </p>
      <Link
        href="/"
        className={buttonVariants({ size: "lg", className: "mt-8 w-fit" })}
      >
        Go to the home page
      </Link>
    </div>
  )
}
