"use client"

import { teacherApi } from "@/lib/client"
import {
  ConfirmButton,
  ErrorText,
  Loading,
  PageTitle,
  Section,
  date,
  useAction,
  useLoad,
} from "@/components/dash"
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemTitle,
} from "@/components/ui/item"
import { toast } from "@/components/ui/toast"

export default function AccountPage() {
  const { data, error, loading, reload } = useLoad(
    () =>
      teacherApi<{ count: number; lastActiveAt: string | null }>(
        "teacher/sessions"
      ),
    []
  )
  const { busy, error: actError, run } = useAction()

  async function signOutOthers() {
    const res = await run(() =>
      teacherApi<{ signedOut: number }>("teacher/sessions/sign-out-others", {})
    )
    if (res) {
      toast.add({
        title: "Signed out elsewhere",
        description: `${res.signedOut} other sign-in${res.signedOut === 1 ? "" : "s"} ended.`,
      })
      reload()
    }
  }

  return (
    <div>
      <PageTitle>Sign-in sessions</PageTitle>
      <ErrorText>{error || actError}</ErrorText>
      <Section title="Other browsers and devices">
        {loading && !data ? (
          <Loading />
        ) : (
          data && (
            <Item variant="outline">
              <ItemContent>
                <ItemTitle>
                  {data.count === 0
                    ? "You are only signed in here"
                    : `Signed in on ${data.count} other browser${data.count === 1 ? "" : "s"} or device${data.count === 1 ? "" : "s"}`}
                </ItemTitle>
                <ItemDescription>
                  {data.lastActiveAt
                    ? `Last active elsewhere: ${date(data.lastActiveAt)}`
                    : "Includes your Testkart website and app sign-ins."}
                </ItemDescription>
              </ItemContent>
              <ItemActions>
                <ConfirmButton
                  disabled={busy || data.count === 0}
                  message="Sign out of every other browser and device? This site stays signed in."
                  onConfirm={signOutOthers}
                >
                  Sign out everywhere else
                </ConfirmButton>
              </ItemActions>
            </Item>
          )
        )}
      </Section>
    </div>
  )
}
