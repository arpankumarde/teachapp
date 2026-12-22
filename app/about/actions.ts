"use server"

import { redirect } from "next/navigation"
import { api, ApiError } from "@/lib/api"
import { isAuthError } from "@/lib/error-text"
import { getToken } from "@/lib/session"
import { getStore } from "@/lib/store"
import { FOLLOW_SIGN_IN } from "./follow"

export type FollowResult =
  { following: boolean; followers: number } | { error: string }

export async function setFollowing(follow: boolean): Promise<FollowResult> {
  const store = await getStore()
  if (!store) return { error: "This store is not available." }
  const token = await getToken()
  if (!token) redirect(FOLLOW_SIGN_IN)
  try {
    const res = await api<{ isFollowing: boolean; followerCount: number }>(
      "teachers/follow",
      {
        method: "POST",
        token,
        body: { teacherId: store.teacherId, follow: follow === true },
      }
    )
    return { following: res.isFollowing, followers: res.followerCount }
  } catch (e) {
    if (e instanceof ApiError && isAuthError(e.status, e.message))
      redirect(FOLLOW_SIGN_IN)
    return { error: e instanceof Error ? e.message : "Something went wrong" }
  }
}
