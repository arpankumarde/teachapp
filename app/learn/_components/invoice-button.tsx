"use client"

import { Download } from "lucide-react"
import { Button, ErrorText, useAction } from "@/components/dash"
import { studentFile } from "@/lib/client"
import { useGuard } from "../_lib/student"

export function InvoiceButton({ orderId }: { orderId: number }) {
  const guard = useGuard()
  const action = useAction()

  async function download() {
    const file = await action.run(() =>
      guard(() => studentFile(`student/orders/invoice?orderId=${orderId}`))
    )
    if (!file) return
    const url = URL.createObjectURL(file)
    const link = document.createElement("a")
    link.href = url
    link.download = `invoice-order-${orderId}.pdf`
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 60_000)
  }

  return (
    <div className="flex flex-col gap-2">
      <Button
        variant="outline"
        className="self-start"
        disabled={action.busy}
        onClick={download}
      >
        <Download aria-hidden />
        {action.busy ? "Preparing..." : "Download invoice"}
      </Button>
      <ErrorText>{action.error}</ErrorText>
    </div>
  )
}
