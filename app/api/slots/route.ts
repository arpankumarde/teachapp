import { api } from "@/lib/api"
import { getStoreProfile } from "@/lib/catalog"
import { flags } from "@/lib/flags"

// Open 1:1 times for this site's teacher. Public, so visitors can browse before signing in.
export async function GET(request: Request) {
  if (!flags.oneOnOne) return Response.json({ error: "Not found" }, { status: 404 })
  const params = new URL(request.url).searchParams
  const minutes = Number(params.get("durationMinutes"))
  if (![25, 30, 50, 60].includes(minutes)) {
    return Response.json({ error: "Unsupported class length" }, { status: 400 })
  }
  const { teacher } = await getStoreProfile()
  const sp = new URLSearchParams({
    teacherId: String(teacher.id),
    durationMinutes: String(minutes),
  })
  for (const key of ["from", "to"]) {
    const v = params.get(key)
    if (v && !Number.isNaN(Date.parse(v)))
      sp.set(key, new Date(v).toISOString())
  }
  try {
    const res = await api<{ slots: { startTime: string; endTime: string }[] }>(
      `mentorship/slots?${sp}`,
      { revalidate: false }
    )
    return Response.json({ slots: res.slots })
  } catch (e) {
    return Response.json(
      { error: e instanceof Error ? e.message : "Could not load times" },
      { status: 400 }
    )
  }
}
