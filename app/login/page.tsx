import { redirect } from "next/navigation"
import { LoginForm } from "@/components/login-form"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { getToken } from "@/lib/session"

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const raw = (await searchParams).next
  const next =
    typeof raw === "string" && raw.startsWith("/") && !raw.startsWith("//")
      ? raw
      : "/library"
  if (await getToken()) redirect(next)

  return (
    <Card className="mx-auto max-w-sm">
      <CardHeader>
        <CardTitle>Sign in</CardTitle>
        <CardDescription>
          Use the mobile number or email on your Testkart account, or a new one.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <LoginForm next={next} />
      </CardContent>
    </Card>
  )
}
