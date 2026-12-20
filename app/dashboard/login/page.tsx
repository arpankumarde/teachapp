import { redirect } from "next/navigation"
import { LoginForm } from "@/components/login-form"
import { canSign } from "@/lib/sign"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { getTeacher } from "@/lib/teacher"

export default async function TeacherLoginPage() {
  if (await getTeacher()) redirect("/dashboard")

  return (
    <Card className="mx-auto mt-8 w-full max-w-md rounded-3xl">
      <CardHeader>
        <CardTitle className="font-display text-2xl font-semibold">
          Teacher sign in
        </CardTitle>
        <CardDescription>
          Use the mobile number or email on your Testkart teacher account.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <LoginForm next="/dashboard" audience="teacher" captcha={!canSign()} />
      </CardContent>
    </Card>
  )
}
