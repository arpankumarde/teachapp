"use client"

import {
  Empty,
  ErrorText,
  LinkButton,
  Loading,
  PageTitle,
  date,
  money,
} from "@/components/dash"
import { Badge } from "@/components/ui/badge"
import { qs, studentApi } from "@/lib/client"
import { InvoiceButton } from "../_components/invoice-button"
import { isThisSite, statusVariant, type OrderDetails } from "../_lib/orders"
import { useScope } from "../_lib/scope"
import { useStudentLoad } from "../_lib/student"

type OrderRow = {
  id: number
  createdAt: string | null
  status: string
  totalAmount: number
  itemCount: number
  title: string
  // The seller has issued an invoice for it.
  invoiceAvailable?: boolean
}

// orders/list carries no teacher, so each order's items are read to keep only
// this site's orders. Recent orders only, in small batches.
const MAX_ORDERS = 50

export default function OrdersPage() {
  const scope = useScope()
  const { data, error, loading } = useStudentLoad(async () => {
    const list = await studentApi<{ orders: OrderRow[] }>(
      `orders/list${qs({ page: 1, limit: MAX_ORDERS })}`
    )
    const orders = list.orders.slice(0, MAX_ORDERS)
    const keep = new Set<number>()
    for (let i = 0; i < orders.length; i += 10) {
      const batch = await Promise.all(
        orders
          .slice(i, i + 10)
          .map((o) =>
            studentApi<OrderDetails>(`orders/details${qs({ id: o.id })}`).catch(
              () => null
            )
          )
      )
      for (const d of batch) if (d && isThisSite(d, scope)) keep.add(d.id)
    }
    return orders.filter((o) => keep.has(o.id))
  }, [])

  if (loading) return <Loading />
  if (error) return <ErrorText>{error}</ErrorText>

  return (
    <div className="flex flex-col gap-4">
      <PageTitle>My orders</PageTitle>
      {!data?.length ? (
        <Empty>You have no orders on this site yet.</Empty>
      ) : (
        <ul className="divide-y rounded-lg border">
          {data.map((o) => (
            <li
              key={o.id}
              className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:gap-5"
            >
              <div className="min-w-0 flex-1">
                <h2 className="text-base leading-snug font-semibold">
                  {o.title}
                </h2>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  Order #{o.id}, {date(o.createdAt)}
                </p>
                {o.status === "completed" &&
                  o.totalAmount > 0 &&
                  o.invoiceAvailable && (
                    <div className="mt-2">
                      <InvoiceButton orderId={o.id} />
                    </div>
                  )}
              </div>
              <div className="flex items-center gap-4">
                <Badge variant={statusVariant(o.status)} className="capitalize">
                  {o.status}
                </Badge>
                <span className="text-base font-bold whitespace-nowrap tabular-nums sm:min-w-20 sm:text-end">
                  {money(o.totalAmount)}
                </span>
                <span className="max-sm:ms-auto">
                  <LinkButton href={`/learn/orders/${o.id}`}>View</LinkButton>
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
