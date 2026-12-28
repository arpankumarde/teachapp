"use client"

import Link from "next/link"
import {
  cloneElement,
  isValidElement,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from "react"
import { cn } from "@/lib/utils"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox as UiCheckbox } from "@/components/ui/checkbox"
import {
  Field as UiField,
  FieldDescription,
  FieldLabel,
} from "@/components/ui/field"
import { Input as UiInput } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Progress } from "@/components/ui/progress"
import { Spinner } from "@/components/ui/spinner"
import {
  Table as UiTable,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Textarea as UiTextarea } from "@/components/ui/textarea"
import { uploadFile } from "@/lib/upload"

// Thin wrappers over the shadcn components in components/ui, shared by every
// dashboard and student page. For anything not covered here, use components/ui directly.

// Loads on mount and whenever `deps` change; `reload()` fetches again.
export function useLoad<T>(load: () => Promise<T>, deps: unknown[] = []) {
  const loadRef = useRef(load)
  const [tick, setTick] = useState(0)
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const key = JSON.stringify(deps)

  useEffect(() => {
    loadRef.current = load
  })

  useEffect(() => {
    let alive = true
    loadRef.current().then(
      (d) => {
        if (!alive) return
        setData(d)
        setError(null)
        setLoading(false)
      },
      (e) => {
        if (!alive) return
        setError(e instanceof Error ? e.message : "Failed to load")
        setLoading(false)
      }
    )
    return () => {
      alive = false
    }
  }, [key, tick])

  const reload = useCallback(() => {
    setLoading(true)
    setTick((t) => t + 1)
  }, [])

  return { data, error, loading, reload, setData }
}

// Runs a mutation, tracks busy and error state, and returns the result or null.
export function useAction() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const run = useCallback(
    async <T,>(fn: () => Promise<T>): Promise<T | null> => {
      setBusy(true)
      setError(null)
      try {
        return await fn()
      } catch (e) {
        setError(e instanceof Error ? e.message : "Something went wrong")
        return null
      } finally {
        setBusy(false)
      }
    },
    []
  )
  return { busy, error, run, setError }
}

// The student dashboard sets --page-title to a smaller size (app/learn/_components/shell.tsx).
export function PageTitle({
  children,
  note,
  actions,
}: {
  children: React.ReactNode
  // Small text under the title.
  note?: React.ReactNode
  actions?: React.ReactNode
}) {
  return (
    <div className="mb-6 flex flex-wrap items-center gap-3">
      <div className={note ? "min-w-0 flex-1 basis-64" : "me-auto"}>
        <h1 className="text-[length:var(--page-title,clamp(1.625rem,3.4vw,2.25rem))] leading-tight font-bold tracking-[-0.02em] text-balance">
          {children}
        </h1>
        {note && (
          <div className="mt-2 text-sm text-muted-foreground">{note}</div>
        )}
      </div>
      {actions}
    </div>
  )
}

export function Section({
  title,
  children,
}: {
  title?: string
  children: React.ReactNode
}) {
  return (
    <Card className="mb-6">
      {title && (
        <CardHeader>
          <CardTitle>{title}</CardTitle>
        </CardHeader>
      )}
      <CardContent className="flex flex-col gap-3">{children}</CardContent>
    </Card>
  )
}

export function ErrorText({ children }: { children?: React.ReactNode }) {
  if (!children) return null
  return (
    <Alert variant="destructive">
      <AlertDescription>{children}</AlertDescription>
    </Alert>
  )
}

export function Loading() {
  return (
    <p className="flex items-center gap-2 text-sm text-muted-foreground">
      <Spinner /> Loading...
    </p>
  )
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="text-sm text-muted-foreground">{children}</p>
}

export function Field({
  label,
  children,
  hint,
}: {
  label: string
  children: React.ReactNode
  hint?: string
}) {
  const generatedId = useId()
  let control = children
  let controlId: string | undefined
  if (isValidElement<{ id?: string }>(children)) {
    controlId = children.props.id ?? generatedId
    if (!children.props.id) control = cloneElement(children, { id: controlId })
  }
  return (
    <UiField>
      <FieldLabel htmlFor={controlId}>{label}</FieldLabel>
      {control}
      {hint && <FieldDescription>{hint}</FieldDescription>}
    </UiField>
  )
}

export function Input(props: React.ComponentProps<typeof UiInput>) {
  return <UiInput {...props} />
}

export function Textarea(props: React.ComponentProps<typeof UiTextarea>) {
  return <UiTextarea rows={4} {...props} />
}

export function Select({
  options,
  className,
  ...rest
}: Omit<React.ComponentProps<typeof NativeSelect>, "children"> & {
  options: { value: string | number; label: string }[]
}) {
  return (
    <NativeSelect className={cn("w-full", className)} {...rest}>
      {options.map((o) => (
        <NativeSelectOption key={o.value} value={o.value}>
          {o.label}
        </NativeSelectOption>
      ))}
    </NativeSelect>
  )
}

export function Checkbox({
  label,
  checked,
  defaultChecked,
  disabled,
  name,
  onChange,
  onCheckedChange,
}: {
  label: string
  checked?: boolean
  defaultChecked?: boolean
  disabled?: boolean
  name?: string
  onChange?: (e: { target: { checked: boolean } }) => void
  onCheckedChange?: (checked: boolean) => void
}) {
  const id = useId()
  return (
    <div className="flex items-center gap-2">
      <UiCheckbox
        id={id}
        name={name}
        checked={checked}
        defaultChecked={defaultChecked}
        disabled={disabled}
        onCheckedChange={(v) => {
          onCheckedChange?.(v)
          onChange?.({ target: { checked: v } })
        }}
      />
      <Label htmlFor={id}>{label}</Label>
    </div>
  )
}

export type Column<T> = {
  label: string
  render: (row: T) => React.ReactNode
}

export function Table<T>({
  rows,
  columns,
  rowKey,
  empty = "Nothing here yet.",
}: {
  rows: T[]
  columns: Column<T>[]
  rowKey: (row: T) => string | number
  empty?: string
}) {
  if (!rows.length) return <Empty>{empty}</Empty>
  return (
    <UiTable>
      <TableHeader>
        <TableRow>
          {columns.map((c) => (
            <TableHead key={c.label}>{c.label}</TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((r) => (
          <TableRow key={rowKey(r)}>
            {columns.map((c) => (
              <TableCell key={c.label} className="whitespace-normal">
                {c.render(r)}
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </UiTable>
  )
}

export function LinkButton({
  href,
  children,
}: {
  href: string
  children: React.ReactNode
}) {
  return (
    <Link
      href={href}
      className={cn(
        buttonVariants({ variant: "outline", size: "sm" }),
        "no-underline!"
      )}
    >
      {children}
    </Link>
  )
}

export function FileInput({
  folder,
  accept,
  onUploaded,
  label = "Upload",
}: {
  folder: string
  accept?: string
  onUploaded: (file: {
    key: string
    publicUrl: string
    name: string
    size: number
  }) => void
  label?: string
}) {
  const [progress, setProgress] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)

  return (
    <div className="flex flex-col gap-2">
      <UiInput
        type="file"
        accept={accept}
        aria-label={label}
        disabled={progress !== null}
        onChange={async (e) => {
          const file = e.target.files?.[0]
          e.target.value = ""
          if (!file) return
          setError(null)
          setProgress(0)
          try {
            const res = await uploadFile(file, folder, {
              onProgress: setProgress,
            })
            onUploaded({ ...res, name: file.name, size: file.size })
          } catch (err) {
            setError(err instanceof Error ? err.message : "Upload failed")
          } finally {
            setProgress(null)
          }
        }}
      />
      {progress !== null && <Progress value={Math.round(progress * 100)} />}
      <ErrorText>{error}</ErrorText>
    </div>
  )
}

export function ConfirmButton({
  onConfirm,
  children,
  message = "Are you sure?",
  disabled,
}: {
  onConfirm: () => void
  children: React.ReactNode
  message?: string
  disabled?: boolean
}) {
  return (
    <Button
      type="button"
      variant="destructive"
      size="sm"
      disabled={disabled}
      onClick={() => {
        if (window.confirm(message)) onConfirm()
      }}
    >
      {children}
    </Button>
  )
}

export function money(n: number | string | null | undefined) {
  const v = Number(n ?? 0)
  return `Rs ${v.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`
}

export function date(d: string | Date | null | undefined) {
  if (!d) return "-"
  return new Date(d).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  })
}

export { Button }
