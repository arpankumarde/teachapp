"use client"

import { useState } from "react"
import { Button, Section, Table, useLoad } from "@/components/dash"
import { Badge } from "@/components/ui/badge"
import { qs, studentApi } from "@/lib/client"

type Entry = {
  rank: number
  studentName: string
  score: number
  timeTaken: number
}

const FIRST = 10
const STEP = 50

// Every student's best attempt at one test of a series. Hidden when it cannot be read.
export function TestLeaderboard({ testItemId }: { testItemId: number }) {
  const [shown, setShown] = useState(FIRST)
  const { data } = useLoad(
    () =>
      studentApi<{ leaderboard: Entry[]; currentUserBestRank: Entry | null }>(
        `tests/leaderboard${qs({ testItemId })}`
      ),
    [testItemId]
  )
  if (!data) return null
  const { leaderboard, currentUserBestRank: mine } = data
  const rows = leaderboard.slice(0, shown)
  if (mine && mine.rank > rows.length) rows.push(mine)
  return (
    <Section title="Leaderboard">
      {mine && (
        <div>
          <Badge>
            Your rank #{mine.rank} of {leaderboard.length} with {mine.score}{" "}
            marks
          </Badge>
        </div>
      )}
      <Table
        rows={rows}
        rowKey={(r) => r.rank}
        empty="The leaderboard appears once students submit this test."
        columns={[
          { label: "Rank", render: (r) => `#${r.rank}` },
          {
            label: "Student",
            render: (r) =>
              r.rank === mine?.rank ? (
                <span className="font-semibold">{r.studentName} (you)</span>
              ) : (
                r.studentName
              ),
          },
          { label: "Score", render: (r) => r.score },
          {
            label: "Time",
            render: (r) => (
              <span className="whitespace-nowrap">
                {Math.round(r.timeTaken)} min
              </span>
            ),
          },
        ]}
      />
      {leaderboard.length > shown && (
        <div>
          <Button variant="outline" onClick={() => setShown((n) => n + STEP)}>
            Show more
          </Button>
        </div>
      )}
      <p className="text-sm text-muted-foreground">
        Ranked by each student&apos;s best score, then by the time they took.
      </p>
    </Section>
  )
}
