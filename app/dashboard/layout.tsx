import { notFound } from "next/navigation"
import { flags } from "@/lib/flags"

export default function DashboardShell({
  children,
}: {
  children: React.ReactNode
}) {
  // Off at launch: teachers manage everything in the Testkart console (PLAN.md decision 13).
  if (!flags.teacherDashboard) notFound()
  return (
    <div className="flex min-h-dvh flex-col bg-sidebar">
      <header className="border-b bg-background">
        <div className="mx-auto flex h-14 w-full max-w-7xl items-center gap-3 px-4 sm:px-6">
          <span className="font-display text-lg font-semibold">TeachApp</span>
          <span className="text-sm text-muted-foreground">
            Teacher dashboard
          </span>
        </div>
      </header>
      <div className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        {children}
      </div>
    </div>
  )
}
