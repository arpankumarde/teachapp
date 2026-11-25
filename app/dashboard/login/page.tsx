import { redirect } from "next/navigation"
import { LoginForm } from "@/components/login-form"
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
    <Card className="mx-auto max-w-sm">
      <CardHeader>
        <CardTitle>Teacher sign in</CardTitle>
        <CardDescription>
          Use the mobile number or email on your Testkart teacher account.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <LoginForm next="/dashboard" audience="teacher" />
      </CardContent>
    </Card>
  )
}
