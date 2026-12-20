import { PolicyPage, policyMetadata } from "@/components/site/legal"

export const metadata = policyMetadata("privacy")

export default function Page() {
  return <PolicyPage kind="privacy" />
}
