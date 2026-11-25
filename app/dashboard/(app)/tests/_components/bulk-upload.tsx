"use client"

import { useState } from "react"
import {
  Button,
  ErrorText,
  Field,
  Input,
  Textarea,
  useAction,
} from "@/components/dash"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  CSV_HEADER,
  downloadCsvTemplate,
  parseQuestionCsv,
  type ParsedRow,
} from "../_lib/api"

// Reads questions from a CSV in the Testkart template and hands the valid ones to `onUpload`.
export function BulkUpload({
  onUpload,
  extra,
}: {
  onUpload: (questions: Record<string, unknown>[]) => Promise<unknown>
  extra?: React.ReactNode
}) {
  const [text, setText] = useState("")
  const [rows, setRows] = useState<ParsedRow[] | null>(null)
  const { busy, error, run } = useAction()
  const valid = (rows ?? []).filter((r) => r.question)
  const invalid = (rows ?? []).filter((r) => !r.question)

  const parse = (src: string) => {
    setText(src)
    setRows(src.trim() ? parseQuestionCsv(src) : null)
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted-foreground">
        Upload a CSV with the columns {CSV_HEADER.join(", ")}. Question types:
        single_correct_mcq, multiple_correct_mcq, numerical, comprehension,
        assertion_reason. Match the following questions are added one by one.
        Save Excel sheets as CSV first.
      </p>
      <div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={downloadCsvTemplate}
        >
          Download CSV template
        </Button>
      </div>
      <Field label="CSV file">
        <Input
          type="file"
          accept=".csv,text/csv"
          onChange={async (e) => {
            const file = e.target.files?.[0]
            e.target.value = ""
            if (file) parse(await file.text())
          }}
        />
      </Field>
      <Field label="Or paste CSV text">
        <Textarea
          rows={5}
          value={text}
          onChange={(e) => parse(e.target.value)}
        />
      </Field>
      {extra}
      {rows && (
        <Alert>
          <AlertDescription>
            {valid.length} valid question(s), {invalid.length} row(s) with
            errors.
          </AlertDescription>
        </Alert>
      )}
      {invalid.length > 0 && (
        <ul className="flex max-h-40 flex-col gap-1 overflow-y-auto text-sm text-destructive">
          {invalid.map((r) => (
            <li key={r.row}>
              Row {r.row}: {r.errors.join("; ")}
            </li>
          ))}
        </ul>
      )}
      <ErrorText>{error}</ErrorText>
      <div>
        <Button
          type="button"
          disabled={busy || !valid.length || invalid.length > 0}
          onClick={async () => {
            const ok = await run(() => onUpload(valid.map((r) => r.question!)))
            if (ok !== null) {
              setText("")
              setRows(null)
            }
          }}
        >
          {busy ? "Uploading..." : `Upload ${valid.length} question(s)`}
        </Button>
      </div>
    </div>
  )
}
