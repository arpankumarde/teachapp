// What a paid order needs to know about the student for its GST invoice: a real name and
// the state they are billed from. Same rules as Testkart's helpers/isPlaceholderDisplayName
// and helpers/indianLocationsData; Testkart refuses any other spelling of a state.

export const INDIAN_STATES = [
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chhattisgarh",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
  "Andaman and Nicobar Islands",
  "Chandigarh",
  "Dadra and Nagar Haveli and Daman and Diu",
  "Delhi",
  "Jammu and Kashmir",
  "Ladakh",
  "Lakshadweep",
  "Puducherry",
]

export type BuyerNeeds = { name: boolean; state: boolean }

export function isIndianState(value: unknown): value is string {
  return typeof value === "string" && INDIAN_STATES.includes(value)
}

// Accounts made by a one-time code start out named "User_<id>".
export function isPlaceholderName(name: string | null | undefined) {
  return !name?.trim() || /^user[_\s]/i.test(name.trim())
}

export function nameProblem(name: string) {
  const trimmed = name.trim()
  if (trimmed.length < 2) return "Enter your full name."
  if (trimmed.length > 100) return "Use a name of 100 characters or less."
  if (isPlaceholderName(trimmed)) return "Enter your real name."
  return null
}
