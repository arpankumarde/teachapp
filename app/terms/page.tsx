import { PolicyPage, policyMetadata } from "@/components/site/legal"

export const generateMetadata = () => policyMetadata("terms")

export default function Page() {
  return <PolicyPage kind="terms" />
}
