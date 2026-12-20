import { PolicyPage, policyMetadata } from "@/components/site/legal"

type Props = PageProps<"/legal/[page]">

export async function generateMetadata({ params }: Props) {
  return policyMetadata((await params).page, true)
}

export default async function Page({ params }: Props) {
  return <PolicyPage kind={(await params).page} own />
}
