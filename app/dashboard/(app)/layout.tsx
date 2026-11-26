import { logoutTeacher } from "@/app/actions"
import { DashNav, type NavGroup } from "@/components/dash-nav"
import { Button } from "@/components/ui/button"
import { requireTeacher } from "@/lib/teacher"

const NAV: NavGroup[] = [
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
    <div className="flex flex-col gap-6 md:flex-row md:gap-8">
      <aside className="flex shrink-0 flex-col gap-5 md:sticky md:top-6 md:w-52 md:self-start">
        <div className="rounded-xl border bg-background px-3 py-3">
          <p className="truncate font-semibold">{teacher.displayName}</p>
          <form action={logoutTeacher}>
            <Button
              type="submit"
              variant="link"
              size="sm"
              className="h-auto px-0 text-muted-foreground"
            >
              Sign out
            </Button>
          </form>
        </div>
        <DashNav groups={NAV} />
      </aside>
      <div className="min-w-0 flex-1 rounded-2xl border bg-background p-4 sm:p-6">
        {children}
      </div>
    </div>
  )
}
