"use client"

import { useRouter } from "next/navigation"
import { useCallback } from "react"
import { useLoad } from "@/components/dash"
import { ClientApiError } from "@/lib/client"

// The backend also answers some expired sessions with a 500 that says so.
export function isSignedOut(e: unknown) {
  return (
    e instanceof ClientApiError &&
    (e.status === 401 ||
      /not authenticated|jwt expired|session expired/i.test(e.message))
  )
}

export function loginHref() {
  const here = window.location.pathname + window.location.search
  return `/login?next=${encodeURIComponent(here)}`
}

// Wraps a student call so a dead session sends the student to sign in.
export function useGuard() {
  const router = useRouter()
  return useCallback(
    async <T>(fn: () => Promise<T>): Promise<T> => {
      try {
        return await fn()
      } catch (e) {
        if (isSignedOut(e)) router.replace(loginHref())
        throw e
      }
    },
    [router]
  )
}

export function useStudentLoad<T>(load: () => Promise<T>, deps: unknown[]) {
  const guard = useGuard()
  return useLoad(() => guard(load), deps)
}
