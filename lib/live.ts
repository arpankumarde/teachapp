export type LivePrices = {
  classShort: number
  classFull: number
  trialShort: number
  trialFull: number
  trialDiscount: boolean
}

export type TrialState = "eligible" | "booked" | "done"

export type Offerings = {
  teacher: {
    id: number
    slug: string | null
    displayName: string
    avatarUrl: string | null
    bio: string | null
    tagline: string | null
    timezone: string
  }
  enabled: boolean
  introVideoUrl: string | null
  durations: { durationMinutes: number; price: number }[]
  prices: LivePrices | null
  maxClassesPerWeek: number
  isTrialEligible: boolean
  trialState: TrialState | null
  activePackageId: string | null
  balance: number | null
}

// Weeks in one package cycle, as set by Testkart.
export const PACKAGE_WEEKS = 4

// Hours before a class when a student can still cancel or move it for free.
export const FREE_CHANGE_HOURS = 6
