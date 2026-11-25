import Link from "next/link"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  effectivePrice,
  getTenantProfile,
  itemsOf,
  rupees,
  SECTIONS,
} from "@/lib/catalog"

export default async function Home() {
  const profile = await getTenantProfile()
  const { teacher } = profile
  const name = teacher.academyName || teacher.displayName

  return (
    <div className="flex flex-col gap-8">
      <section className="flex items-center gap-4">
        <Avatar className="size-16">
          {teacher.avatarUrl && <AvatarImage src={teacher.avatarUrl} alt="" />}
          <AvatarFallback>{name.slice(0, 1)}</AvatarFallback>
        </Avatar>
        <div>
          <h1 className="text-xl font-semibold">{name}</h1>
          {teacher.tagline && (
            <p className="text-sm text-muted-foreground">{teacher.tagline}</p>
          )}
        </div>
      </section>

      {SECTIONS.map(({ kind, label }) => {
        const items = itemsOf(profile, kind)
        if (!items.length) return null
        return (
          <section key={kind} className="flex flex-col gap-3">
            <h2 className="text-lg font-semibold">{label}</h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((item) => {
                const price = effectivePrice(item)
                return (
                  <Link key={item.id} href={`/${kind}/${item.slug}`}>
                    <Card className="h-full transition-colors hover:bg-muted">
                      <CardHeader>
                        <CardTitle>{item.title}</CardTitle>
                        {item.itemCount != null && (
                          <CardDescription>
                            {item.itemCount} items
                          </CardDescription>
                        )}
                      </CardHeader>
                      <CardFooter className="mt-auto">
                        <Badge variant={price === 0 ? "secondary" : "default"}>
                          {rupees(price)}
                        </Badge>
                      </CardFooter>
                    </Card>
                  </Link>
                )
              })}
            </div>
          </section>
        )
      })}
    </div>
  )
}
