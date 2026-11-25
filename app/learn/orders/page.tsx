"use client"

import {
  ErrorText,
  LinkButton,
  Loading,
  PageTitle,
  Section,
  Table,
  date,
  money,
} from "@/components/dash"
import { Badge } from "@/components/ui/badge"
import { qs, studentApi } from "@/lib/client"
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
      <Section>
        <Table
          rows={data ?? []}
          rowKey={(o) => o.id}
          empty="You have no orders on this site yet."
          columns={[
            { label: "Order", render: (o) => `#${o.id}` },
            { label: "Items", render: (o) => o.title },
            { label: "Date", render: (o) => date(o.createdAt) },
            {
              label: "Status",
              render: (o) => (
                <Badge variant={statusVariant(o.status)}>{o.status}</Badge>
              ),
            },
            { label: "Total", render: (o) => money(o.totalAmount) },
            {
              label: "Actions",
              render: (o) => (
                <LinkButton href={`/learn/orders/${o.id}`}>View</LinkButton>
              ),
            },
          ]}
        />
      </Section>
    </div>
  )
}
