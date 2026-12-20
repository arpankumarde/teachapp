"use client"

import { useParams } from "next/navigation"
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
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { qs, studentApi } from "@/lib/client"
import {
  isThisSite,
  itemHref,
  statusVariant,
  type OrderDetails,
} from "../../_lib/orders"
import { useScope } from "../../_lib/scope"
import { useStudentLoad } from "../../_lib/student"

const TYPE_LABEL = {
  course: "Course",
  test: "Test series",
  product: "Study notes",
  bundle: "Bundle",
}

export default function OrderPage() {
  const params = useParams<{ id: string }>()
  const id = Number(params.id)
  const scope = useScope()
  const { data, error, loading } = useStudentLoad(
    () => studentApi<OrderDetails>(`orders/details${qs({ id })}`),
    [id]
  )

  if (loading) return <Loading />
  if (error) return <ErrorText>{error}</ErrorText>
  if (!data || !isThisSite(data, scope))
    return <ErrorText>This order is not from this site.</ErrorText>

  return (
    <div className="flex flex-col gap-4">
      <PageTitle
        actions={<LinkButton href="/learn/orders">All orders</LinkButton>}
      >
        Order #{data.id}
      </PageTitle>

      {data.paymentFailure && (
        <Alert variant="destructive">
          <AlertTitle>Payment failed</AlertTitle>
          <AlertDescription>{data.paymentFailure.message}</AlertDescription>
        </Alert>
      )}
      {data.refund && (
        <Alert>
          <AlertTitle>Refunded {date(data.refund.refundedAt)}</AlertTitle>
          {data.refund.reason && (
            <AlertDescription>{data.refund.reason}</AlertDescription>
          )}
        </Alert>
      )}

      <Section title="Summary">
        <dl className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3">
          {[
            {
              label: "Status",
              value: (
                <Badge
                  variant={statusVariant(data.status)}
                  className="capitalize"
                >
                  {data.status}
                </Badge>
              ),
            },
            { label: "Date", value: date(data.createdAt) },
            { label: "Subtotal", value: money(data.subtotal) },
            {
              label: "Discount",
              value: `${money(data.discountAmount)}${data.promoCode ? ` (${data.promoCode})` : ""}`,
            },
            { label: "Total", value: money(data.totalAmount) },
            ...(data.paymentTransactionId
              ? [{ label: "Transaction", value: data.paymentTransactionId }]
              : []),
          ].map((r) => (
            <div key={r.label} className="min-w-0">
              <dt className="text-sm text-muted-foreground">{r.label}</dt>
              <dd className="text-base font-semibold break-words">{r.value}</dd>
            </div>
          ))}
        </dl>
      </Section>

      <Section title="Items">
        <Table
          rows={data.items}
          rowKey={(i) => i.orderItemId}
          columns={[
            { label: "Item", render: (i) => i.title },
            {
              label: "Type",
              render: (i) => TYPE_LABEL[i.itemType] ?? i.itemType,
            },
            { label: "Price", render: (i) => money(i.priceAtPurchase) },
            {
              label: "Actions",
              render: (i) => {
                const href = itemHref(i)
                return href && data.status === "completed" ? (
                  <LinkButton href={href}>Open</LinkButton>
                ) : null
              },
            },
          ]}
        />
      </Section>
    </div>
  )
}
