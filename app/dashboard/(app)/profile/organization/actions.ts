"use server"

import { api } from "@/lib/api"
import { getTeacher } from "@/lib/teacher"

export type OrgProfile = {
  id: string
  name: string
  slug: string
  orgType: string
  description: string | null
  logoUrl: string | null
  coverImageUrl: string | null
  location: string | null
  websiteUrl: string | null
  phoneNumber: string | null
  foundedYear: number | null
  instituteSize: string | null
  specialties: string[] | null
  socialLinks: Record<string, string | undefined> | null
}

// The organisation editor needs the full public profile, which lives outside the
// teacher proxy's allowed paths, so it is read here on the server.
export async function loadOrgProfile(orgSlug: string): Promise<OrgProfile> {
  if (!(await getTeacher())) throw new Error("Not signed in")
  const res = await api<{ organization: OrgProfile }>(
    `organizations/profile?orgSlug=${encodeURIComponent(orgSlug)}`,
    { revalidate: false }
  )
  return res.organization
}
