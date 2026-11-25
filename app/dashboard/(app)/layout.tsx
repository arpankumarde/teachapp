import Link from "next/link"
import { logoutTeacher } from "@/app/actions"
import { Button, buttonVariants } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { requireTeacher } from "@/lib/teacher"

const NAV: { group: string; links: [string, string][] }[] = [
  { group: "", links: [["/dashboard", "Overview"]] },
  {
    group: "Content",
    links: [
      ["/dashboard/courses", "Courses"],
      ["/dashboard/tests", "Test series"],
      ["/dashboard/question-bank", "Question bank"],
      ["/dashboard/live-tests", "Live tests"],
      ["/dashboard/notes", "Study notes"],
      ["/dashboard/bundles", "Bundles"],
      ["/dashboard/live-classes", "Live classes"],
      ["/dashboard/posts", "Posts"],
    ],
  },
  {
    group: "Selling",
    links: [
      ["/dashboard/promo-codes", "Promo codes"],
      ["/dashboard/sales", "Sales and analytics"],
      ["/dashboard/students", "Students"],
      ["/dashboard/reviews", "Reviews"],
      ["/dashboard/wallet", "Earnings and payouts"],
    ],
  },
  {
    group: "Account",
    links: [
      ["/dashboard/profile", "Profile"],
      ["/dashboard/team", "Team"],
      ["/dashboard/plan", "Plan"],
      ["/dashboard/support", "Support"],
      ["/dashboard/trash", "Trash"],
      ["/dashboard/account", "Sign-in sessions"],
    ],
  },
]

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const teacher = await requireTeacher()

  return (
    <div className="flex flex-col gap-6 md:flex-row">
      <aside className="flex shrink-0 flex-col gap-4 text-sm md:w-48">
        <div>
          <p className="font-semibold">{teacher.displayName}</p>
          <form action={logoutTeacher}>
            <Button type="submit" variant="link" size="sm" className="px-0">
              Sign out
            </Button>
          </form>
        </div>
        {NAV.map(({ group, links }) => (
          <nav key={group || "main"} className="flex flex-col gap-0.5">
            {group && <Separator className="mb-2" />}
            {group && (
              <span className="text-xs font-medium text-muted-foreground uppercase">
                {group}
              </span>
            )}
            {links.map(([href, label]) => (
              <Link
                key={href}
                href={href}
                className={buttonVariants({
                  variant: "ghost",
                  size: "sm",
                  className: "justify-start",
                })}
              >
                {label}
              </Link>
            ))}
          </nav>
        ))}
      </aside>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  )
}
