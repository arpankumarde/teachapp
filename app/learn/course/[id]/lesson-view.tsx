"use client"

import { useState } from "react"
import { Button, Empty, ErrorText, Loading } from "@/components/dash"
import { LetterBubble } from "@/components/site/letter-bubble"
import { Badge } from "@/components/ui/badge"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { studentApi } from "@/lib/client"
import { Html } from "../../_components/html"
import { PdfFrame } from "../../_components/pdf-frame"
import { useStudentLoad } from "../../_lib/student"

export type Lesson = {
  id: number
  title: string
  description: string | null
  contentType: "video" | "text" | "quiz" | "pdf"
  contentUrl: string | null
  textContent: string | null
  orderIndex: number
}

type SignedVideo = {
  signedUrl: string
  player: "r2" | "youtube" | "gumlet"
  gumletState?: "ready" | "processing"
}

const isYouTube = (url: string) =>
  url.includes("youtube.com/") || url.includes("youtu.be/")

function youTubeEmbed(url: string) {
  const m = url.match(
    /(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([a-zA-Z0-9_-]+)/
  )
  return m
    ? `https://www.youtube-nocookie.com/embed/${m[1]}?rel=0&modestbranding=1`
    : url
}

export function LessonView({
  courseId,
  lesson,
}: {
  courseId: number
  lesson: Lesson
}) {
  return (
    <div className="flex flex-col gap-4">
      {lesson.description && (
        <p className="text-sm text-muted-foreground">{lesson.description}</p>
      )}
      {lesson.contentType === "video" && (
        <VideoLesson courseId={courseId} lesson={lesson} />
      )}
      {lesson.contentType === "pdf" &&
        (lesson.contentUrl ? (
          <PdfFrame
            title={lesson.title}
            getUrl={() => Promise.resolve(lesson.contentUrl as string)}
          />
        ) : (
          <Empty>This PDF is not available.</Empty>
        ))}
      {lesson.contentType === "text" &&
        (lesson.textContent ? (
          <Html html={lesson.textContent} />
        ) : (
          <Empty>No content.</Empty>
        ))}
      {lesson.contentType === "quiz" && <QuizLesson raw={lesson.textContent} />}
    </div>
  )
}

function Frame({ src, title }: { src: string; title: string }) {
  return (
    <div className="aspect-video w-full overflow-hidden rounded-xl bg-black">
      <iframe
        src={src}
        title={title}
        className="h-full w-full"
        allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen"
        allowFullScreen
      />
    </div>
  )
}

function VideoLesson({
  courseId,
  lesson,
}: {
  courseId: number
  lesson: Lesson
}) {
  const url = lesson.contentUrl
  const { data, error, loading } = useStudentLoad(async () => {
    if (!url) return null
    if (isYouTube(url))
      return { signedUrl: url, player: "youtube" } as SignedVideo
    return studentApi<SignedVideo>("student/course/signed-video-url", {
      courseId,
      lessonId: lesson.id,
      videoUrl: url,
    })
  }, [courseId, lesson.id])

  if (!url) return <Empty>This video is not available.</Empty>
  if (loading) return <Loading />
  if (error || !data)
    return <ErrorText>{error ?? "Video not available"}</ErrorText>

  if (data.player === "gumlet") {
    if (data.gumletState === "processing" || !data.signedUrl)
      return (
        <Empty>This video is still being processed. Try again later.</Empty>
      )
    return <Frame src={data.signedUrl} title={lesson.title} />
  }
  if (data.player === "youtube" || isYouTube(data.signedUrl)) {
    return <Frame src={youTubeEmbed(data.signedUrl)} title={lesson.title} />
  }
  return (
    <video
      src={data.signedUrl}
      controls
      controlsList="nodownload"
      onContextMenu={(e) => e.preventDefault()}
      className="aspect-video w-full rounded-xl bg-black"
    />
  )
}

type QuizQuestion = {
  id: string
  questionText: string
  optionA?: string
  optionB?: string
  optionC?: string
  optionD?: string
  optionE?: string
  correctAnswer: string
  explanation?: string
}

const LETTERS = ["A", "B", "C", "D", "E"] as const

function parseQuiz(raw: string | null): QuizQuestion[] {
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed?.questions) ? parsed.questions : []
  } catch {
    return []
  }
}

function QuizLesson({ raw }: { raw: string | null }) {
  const questions = parseQuiz(raw)
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [checked, setChecked] = useState(false)

  if (questions.length === 0) return <Empty>No quiz questions.</Empty>
  const score = questions.filter(
    (q) => answers[q.id] === q.correctAnswer
  ).length

  return (
    <div className="flex flex-col gap-5">
      {questions.map((q, i) => (
        <div key={q.id} className="flex flex-col gap-2">
          <div className="flex gap-2 text-base leading-relaxed font-medium">
            <span>{i + 1}.</span>
            <Html html={q.questionText} />
          </div>
          <RadioGroup
            value={answers[q.id] ?? null}
            onValueChange={(v) =>
              !checked && setAnswers((a) => ({ ...a, [q.id]: String(v) }))
            }
          >
            {LETTERS.filter((l) => q[`option${l}`]).map((l) => (
              <Label
                key={l}
                className="group/option w-fit rounded-lg text-base font-normal has-focus-visible:ring-3 has-focus-visible:ring-ring/50"
              >
                <RadioGroupItem
                  value={l}
                  disabled={checked}
                  className="sr-only absolute!"
                />
                <LetterBubble letter={l} />
                <span className="sr-only">{l}.</span>
                <Html html={q[`option${l}`]} />
                {checked && l === q.correctAnswer && (
                  <Badge variant="secondary">Correct answer</Badge>
                )}
              </Label>
            ))}
          </RadioGroup>
          {checked && q.explanation && (
            <div className="rounded-xl bg-muted p-3">
              <Html html={q.explanation} />
            </div>
          )}
        </div>
      ))}
      <div className="flex items-center gap-3">
        {checked ? (
          <>
            <span className="text-sm font-medium">
              Score: {score} / {questions.length}
            </span>
            <Button
              variant="outline"
              onClick={() => {
                setAnswers({})
                setChecked(false)
              }}
            >
              Try again
            </Button>
          </>
        ) : (
          <Button onClick={() => setChecked(true)}>Check answers</Button>
        )}
      </div>
    </div>
  )
}
