import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { getStoreProfile, rupees } from "@/lib/catalog"
import { FREE_CHANGE_HOURS } from "@/lib/live"
import { getOfferings } from "@/lib/live-server"
import { getUser } from "@/lib/session"
import { Booking } from "./booking"

export const metadata = {
  title: "1:1 classes",
  alternates: { canonical: "/one-on-one" },
}

export default async function OneOnOnePage() {
  const { teacher } = await getStoreProfile()
  const [offerings, user] = await Promise.all([
    getOfferings(teacher.slug, true),
    getUser(),
  ])
  const name = teacher.academyName || teacher.displayName

  if (!offerings?.enabled || !offerings.prices) {
    return (
      <Card className="max-w-2xl">
        <CardHeader>
          <CardTitle>1:1 classes</CardTitle>
          <CardDescription>
            {name} is not taking 1:1 classes right now. Check back soon.
          </CardDescription>
        </CardHeader>
      </Card>
    )
  }

  const { prices } = offerings
  const rows = [
    { minutes: 25, cls: prices.classShort, trial: prices.trialShort },
    { minutes: 50, cls: prices.classFull, trial: prices.trialFull },
  ]

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <section className="flex items-center gap-4">
        <Avatar className="size-16">
          {teacher.avatarUrl && <AvatarImage src={teacher.avatarUrl} alt="" />}
          <AvatarFallback>{teacher.displayName.slice(0, 1)}</AvatarFallback>
        </Avatar>
        <div>
          <h1 className="text-3xl leading-tight font-bold tracking-[-0.02em]">
            1:1 classes with {teacher.displayName}
          </h1>
          <p className="text-base text-muted-foreground">
            Live, one student and one teacher, on video in your browser.
          </p>
        </div>
      </section>

      {offerings.introVideoUrl && (
        <video
          src={offerings.introVideoUrl}
          controls
          preload="metadata"
          className="aspect-video w-full rounded-lg border bg-black"
        />
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        {rows.map((r) => (
          <Card key={r.minutes}>
            <CardHeader>
              <CardTitle>{r.minutes} minute class</CardTitle>
              <CardDescription>
                {rupees(r.cls)} a class
                {r.trial < r.cls && `, trial ${rupees(r.trial)}`}
              </CardDescription>
            </CardHeader>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>
            {offerings.trialState === "done"
              ? "Choose a package"
              : "Book a trial"}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Booking offerings={offerings} signedIn={!!user} />
        </CardContent>
      </Card>

      <p className="text-sm text-muted-foreground">
        You can cancel or move a class for free up to {FREE_CHANGE_HOURS} hours
        before it starts. Later than that, or if you miss it, the class is
        charged. Booking needs a verified email address and mobile number on
        your account.
      </p>
    </div>
  )
}
