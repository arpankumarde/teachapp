import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { PageTitle, Section } from "@/components/dash"
import { getUser } from "@/lib/session"
import { NameForm } from "./name-form"

export const metadata: Metadata = { title: "Profile" }

export default async function ProfilePage() {
  const user = await getUser()
  if (!user) redirect("/login?next=/learn/profile")

  return (
    <div className="max-w-2xl">
      <PageTitle>Profile</PageTitle>
      <Section title="Your name">
        <NameForm name={user.displayName ?? ""} />
      </Section>
      <Section title="Sign-in details">
        <dl className="grid gap-4 sm:grid-cols-2">
          {[
            ["Mobile number", user.mobileNumber],
            ["Email", user.email],
          ].map(([label, value]) => (
            <div key={label}>
              <dt className="text-sm text-muted-foreground">{label}</dt>
              <dd className="font-medium break-words">
                {value || "Not added"}
              </dd>
            </div>
          ))}
        </dl>
      </Section>
    </div>
  )
}
