"use client"

import { ErrorText, Loading } from "@/components/dash"
import { qs, studentApi } from "@/lib/client"
import { useStudentLoad } from "../_lib/student"
import { NoteHtml } from "./html"

export function NoteTextReader({
  productId,
  textId,
}: {
  productId: number
  textId: number
}) {
  const { data, error, loading } = useStudentLoad(
    () =>
      studentApi<{ content: string }>(
        `shop/note-text${qs({ productId, textId })}`
      ),
    [productId, textId]
  )
  if (loading) return <Loading />
  if (error || !data)
    return <ErrorText>{error ?? "Could not open this text"}</ErrorText>
  return <NoteHtml html={data.content} />
}
