import "server-only"
import { cache } from "react"
import { api, ApiError } from "./api"
import { getCaller } from "./caller"
import { db, hasDatabase } from "./db"

// Forms a teacher makes on Testkart and shares as /forms/<id> on this website. Testkart's
// endpoints/forms/respond_POST.schema.ts and helpers/teachForms.tsx describe these shapes and
// check every answer; change both sides together. An event with a fee is registered for through
// a form of its own.

export type FormField = {
  id: string
  label: string
  kind:
    | "short"
    | "long"
    | "email"
    | "phone"
    | "number"
    | "date"
    | "radio"
    | "select"
    | "multi"
  required: boolean
  options: string[]
}

export type StoreForm = {
  id: string
  version: number
  title: string
  description: string
  coverUrl: string | null
  fields: FormField[]
  // Zero for a free form.
  amount: number
}

export type FormAnswer = {
  status?: string
  checkout?: { url: string; params: Record<string, string> }
  receipt?: string
  joinUrl?: string | null
  venue?: string | null
}

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i

export function isFormId(id: string) {
  return UUID.test(id)
}

export function formPath(id: string, receipt?: string) {
  return `/forms/${id}${receipt ? `?receipt=${receipt}` : ""}`
}

// Where PayU posts the student back to (app/forms/[id]/paid/[receipt]).
export function formPaidPath(id: string, receipt: string) {
  return `/forms/${id}/paid/${receipt}`
}

// "closed" when the teacher closed it, or when it is not this store's form.
export const loadForm = cache(
  async (id: string): Promise<StoreForm | "closed"> => {
    try {
      const { form } = await api<{ form: StoreForm }>("forms/respond", {
        method: "POST",
        body: { action: "read", id },
        caller: await getCaller(),
        timeoutMs: 10_000,
      })
      return form
    } catch (e) {
      if (e instanceof ApiError && (e.status === 404 || e.status === 403))
        return "closed"
      throw e
    }
  }
)

export async function loadReceipt(id: string, receipt: string, token: string) {
  return api<FormAnswer>("forms/respond", {
    method: "POST",
    body: { action: "receipt", id, receipt },
    token,
    caller: await getCaller(),
    timeoutMs: 10_000,
  })
}

// The event a form takes the fee for, when it is one of this store's.
export async function eventOfForm(
  storeId: number,
  formId: string
): Promise<{ id: string; slug: string } | null> {
  if (!hasDatabase()) return null
  try {
    const { rows } = await db().query<{ id: string; slug: string }>(
      `select e.id, e.slug
       from teach_forms f join store_events e on e.id = f.event_id
       where f.id = $1 and e.store_id = $2 and e.published`,
      [formId, storeId]
    )
    return rows[0] ?? null
  } catch (e) {
    console.error("[forms]", e instanceof Error ? e.message : e)
    return null
  }
}

export type PromotedForm = {
  id: string
  title: string
  description: string
  coverUrl: string | null
  // Zero for a free form.
  amount: number
}

// The open form the teacher chose to promote on the website's home page, if any. Read each
// time, so promoting or stopping on Testkart shows at once.
export async function promotedForm(
  teacherId: number
): Promise<PromotedForm | null> {
  if (!hasDatabase()) return null
  try {
    const { rows } = await db().query<{
      id: string
      title: string
      description: string | null
      cover_url: string | null
      amount: string
    }>(
      `select id, title, description, cover_url, amount from teach_forms
       where teacher_id = $1 and promote and published and event_id is null
       limit 1`,
      [teacherId]
    )
    const row = rows[0]
    return row
      ? {
          id: row.id,
          title: row.title,
          description: row.description ?? "",
          coverUrl: row.cover_url,
          amount: Number(row.amount),
        }
      : null
  } catch (e) {
    console.error("[forms] promoted", e instanceof Error ? e.message : e)
    return null
  }
}
