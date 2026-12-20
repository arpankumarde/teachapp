import { PolicyPage, policyMetadata } from "@/components/site/legal"

export const generateMetadata = () => policyMetadata("refunds")

export default function Page() {
  return <PolicyPage kind="refunds" />
}
