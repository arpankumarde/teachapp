import Link from "next/link"
import { buttonVariants } from "@/components/ui/button"

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-lg flex-col justify-center px-6 py-24">
      <p className="text-6xl font-bold text-primary">404</p>
      <h1 className="mt-4 text-2xl font-bold">
        This page is not here
      </h1>
      <p className="mt-3 text-lg text-foreground/80">
        The link may be old, or the product is no longer on sale. Check the
        address, or start again from the home page.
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
