"use client"

import { useState } from "react"
import { teacherApi } from "@/lib/client"
import { Button, ErrorText, Input, Section, useAction } from "@/components/dash"
import { Card, CardContent } from "@/components/ui/card"
import { toast } from "@/components/ui/toast"
import type { CourseModule } from "./course-types"

type Draft = {
  id?: string
  title: string
  topics: { id?: string; title: string }[]
}

function move<T>(list: T[], i: number, by: number) {
  const j = i + by
  if (j < 0 || j >= list.length) return list
  const next = [...list]
  ;[next[i], next[j]] = [next[j], next[i]]
  return next
}

export function SyllabusEditor({
  courseId,
  modules,
  onSaved,
}: {
  courseId: string
  modules: CourseModule[]
  onSaved: () => void
}) {
  const action = useAction()
  const [draft, setDraft] = useState<Draft[]>(modules)

  const setModule = (i: number, patch: Partial<Draft>) =>
    setDraft((d) => d.map((m, j) => (j === i ? { ...m, ...patch } : m)))

  const save = async () => {
    const ok = await action.run(() =>
      teacherApi("teacher/live-courses/syllabus", {
        liveCourseId: courseId,
        modules: draft.map((m) => ({
          ...(m.id ? { id: m.id } : {}),
          title: m.title.trim(),
          topics: m.topics.map((t) => ({
            ...(t.id ? { id: t.id } : {}),
            title: t.title.trim(),
          })),
        })),
      })
    )
    if (ok) {
      toast.add({ title: "Syllabus saved" })
      onSaved()
    }
  }

  return (
    <Section title="Syllabus">
      <p className="text-sm text-muted-foreground">
        Modules and their topics. Classes can be linked to a topic.
      </p>
      {draft.map((m, i) => (
        <Card key={m.id ?? `new-${i}`} size="sm">
          <CardContent className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-medium">Module {i + 1}</span>
              <Input
                className="min-w-48 flex-1"
                value={m.title}
                aria-label={`Module ${i + 1} name`}
                placeholder="Module name"
                onChange={(e) => setModule(i, { title: e.target.value })}
              />
              <Button
                size="sm"
                variant="outline"
                onClick={() => setDraft((d) => move(d, i, -1))}
              >
                Up
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setDraft((d) => move(d, i, 1))}
              >
                Down
              </Button>
              <Button
                size="sm"
                variant="destructive"
                onClick={() => setDraft((d) => d.filter((_, j) => j !== i))}
              >
                Remove
              </Button>
            </div>
            {m.topics.map((t, k) => (
              <div
                key={t.id ?? `new-${k}`}
                className="flex flex-wrap items-center gap-2 ps-6"
              >
                <Input
                  className="min-w-48 flex-1"
                  value={t.title}
                  aria-label={`Topic ${k + 1} name`}
                  placeholder="Topic name"
                  onChange={(e) =>
                    setModule(i, {
                      topics: m.topics.map((x, j) =>
                        j === k ? { ...x, title: e.target.value } : x
                      ),
                    })
                  }
                />
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setModule(i, { topics: move(m.topics, k, -1) })
                  }
                >
                  Up
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setModule(i, { topics: move(m.topics, k, 1) })}
                >
                  Down
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() =>
                    setModule(i, {
                      topics: m.topics.filter((_, j) => j !== k),
                    })
                  }
                >
                  Remove
                </Button>
              </div>
            ))}
            <div className="ps-6">
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  setModule(i, { topics: [...m.topics, { title: "" }] })
                }
              >
                Add topic
              </Button>
            </div>
          </CardContent>
        </Card>
      ))}
      <div className="flex gap-2">
        <Button
          variant="outline"
          onClick={() => setDraft((d) => [...d, { title: "", topics: [] }])}
        >
          Add module
        </Button>
        <Button disabled={action.busy} onClick={save}>
          {action.busy ? "Saving..." : "Save syllabus"}
        </Button>
      </div>
      <ErrorText>{action.error}</ErrorText>
    </Section>
  )
}
