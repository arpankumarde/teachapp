import { PolicyPage, policyMetadata } from "@/components/site/legal"

export const generateMetadata = () => policyMetadata("privacy")

export default function Page() {
  return <PolicyPage kind="privacy" />
}
