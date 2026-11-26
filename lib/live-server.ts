import { api } from "./api"
import type { Offerings } from "./live"
import { getToken } from "./session"

// The teacher's 1:1 offer. With the student's token it also says where they stand.
export async function getOfferings(slug: string, withStudent = false) {
  const token = withStudent ? await getToken("student") : null
  return api<Offerings>(
    `mentorship/teacher-offerings?teacherSlug=${encodeURIComponent(slug)}`,
    { token, revalidate: 60 }
  ).catch(() => null)
}
