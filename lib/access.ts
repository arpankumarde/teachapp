import "server-only"
import { api } from "./api"
import { teacherTag } from "./catalog"
import { flags } from "./flags"
import {
  mainPlan,
  NO_ACCESS,
  PLAN_CONTENT,
  type Access,
  type Plan,
} from "./plans"
import type { Kind } from "./product"

type Answer = { plans: Plan[]; access: Access }

const NOTHING: Answer = { plans: [], access: NO_ACCESS }

function sold(plans: Plan[]) {
  if (flags.extraPlans) return plans
  const main = mainPlan(plans)
  return main ? [main] : []
}

function path(kind: Kind, id: number) {
  const type = PLAN_CONTENT[kind]
  return type && `access-plans/item?contentType=${type}&contentId=${id}`
}

// Every plan of an item, shortest first. Empty when it is free, or when they cannot be read
// and the page falls back to the item's own price.
export async function getPlans(
  kind: Kind,
  id: number,
  teacherSlug: string
): Promise<Plan[]> {
  const from = path(kind, id)
  if (!from) return []
  try {
    const { plans } = await api<Answer>(from, {
      revalidate: 300,
      tags: [teacherTag(teacherSlug)],
    })
    return sold(plans)
  } catch (e) {
    console.error("[plans]", kind, id, e instanceof Error ? e.message : e)
    return []
  }
}

// The same plans with this student's own access to the item.
export async function getPlansAndAccess(
  kind: Kind,
  id: number,
  teacherSlug: string,
  token: string | null
): Promise<Answer> {
  const from = path(kind, id)
  if (!from) return NOTHING
  if (token) {
    try {
      const { plans, access } = await api<Answer>(from, { token })
      return { plans: sold(plans), access }
    } catch (e) {
      console.error("[access]", kind, id, e instanceof Error ? e.message : e)
    }
  }
  return { ...NOTHING, plans: await getPlans(kind, id, teacherSlug) }
}
