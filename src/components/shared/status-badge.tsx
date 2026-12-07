import { Badge } from "@/components/ui/badge";
import type { BookingStatus, PaymentStatus } from "@/types/database";

export function BookingStatusBadge({ status }: { status: BookingStatus }) {
  switch (status) {
    case "CONFIRMED":
      return <Badge variant="default">Confirmed</Badge>;
    case "COMPLETED":
      return <Badge variant="success">Completed</Badge>;
    case "RESCHEDULED":
      return <Badge variant="warning">Rescheduled</Badge>;
    case "MISSED":
      return <Badge variant="destructive">Missed</Badge>;
    case "CANCELLED":
      return <Badge variant="secondary">Cancelled</Badge>;
    default:
      return <Badge variant="outline">{status}</Badge>;
  }
}

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  switch (status) {
    case "PAID":
      return <Badge variant="success">Paid</Badge>;
    case "PENDING":
      return <Badge variant="warning">Pending</Badge>;
    case "FAILED":
      return <Badge variant="destructive">Failed</Badge>;
    case "REFUNDED":
      return <Badge variant="secondary">Refunded</Badge>;
    default:
      return <Badge variant="outline">{status}</Badge>;
  }
}
