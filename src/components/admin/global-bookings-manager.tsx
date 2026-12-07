"use client";

import { useState } from "react";
import { Search } from "lucide-react";
import type { Booking, Temple } from "@/types/database";
import { formatCurrency, formatDate, formatTimeRange } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { BookingStatusBadge, PaymentStatusBadge } from "@/components/shared/status-badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export function GlobalBookingsManager({
  bookings,
  temples,
}: {
  bookings: Booking[];
  temples: Temple[];
}) {
  const [search, setSearch] = useState("");
  const [templeFilter, setTempleFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [paymentFilter, setPaymentFilter] = useState("ALL");
  const [dateFilter, setDateFilter] = useState("");

  const filtered = bookings.filter((b) => {
    const matchesSearch =
      b.booking_reference.toLowerCase().includes(search.toLowerCase()) ||
      (b.customer?.full_name || "").toLowerCase().includes(search.toLowerCase());
    const matchesTemple = templeFilter === "ALL" || b.temple_id === templeFilter;
    const matchesStatus = statusFilter === "ALL" || b.booking_status === statusFilter;
    const matchesPayment = paymentFilter === "ALL" || b.payment_status === paymentFilter;
    const matchesDate = !dateFilter || b.collection_date === dateFilter;
    return matchesSearch && matchesTemple && matchesStatus && matchesPayment && matchesDate;
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-bold text-foreground">All Bookings</h1>
        <p className="text-sm text-muted-foreground">
          Global view of bookings, payments, and slot rescheduling across all temples.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <div className="relative">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Ref or customer..."
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Select value={templeFilter} onChange={(e) => setTempleFilter(e.target.value)}>
          <option value="ALL">All Temples</option>
          {temples.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </Select>
        <Input
          type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
        />
        <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="ALL">All Booking Statuses</option>
          <option value="CONFIRMED">Confirmed</option>
          <option value="RESCHEDULED">Rescheduled</option>
          <option value="COMPLETED">Completed</option>
          <option value="MISSED">Missed</option>
          <option value="CANCELLED">Cancelled</option>
        </Select>
        <Select value={paymentFilter} onChange={(e) => setPaymentFilter(e.target.value)}>
          <option value="ALL">All Payment Statuses</option>
          <option value="PAID">Paid</option>
          <option value="PENDING">Pending</option>
        </Select>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Reference</TableHead>
                <TableHead>Temple</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Collection Slot</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Payment</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="py-10 text-center text-muted-foreground">
                    No bookings match your filters.
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((b) => (
                  <TableRow key={b.id}>
                    <TableCell className="font-mono text-xs font-semibold">
                      {b.booking_reference}
                      {b.reschedule_count > 0 && (
                        <span className="ml-1.5 text-[10px] text-amber-700">
                          (Rescheduled ×{b.reschedule_count})
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-sm">{b.temple?.name || "—"}</TableCell>
                    <TableCell>
                      <p className="text-sm font-medium">{b.customer?.full_name || "—"}</p>
                      <p className="text-xs text-muted-foreground">{b.customer?.email}</p>
                    </TableCell>
                    <TableCell>
                      <p className="text-sm">{formatDate(b.collection_date)}</p>
                      <p className="text-xs text-muted-foreground">
                        {formatTimeRange(b.collection_start_time, b.collection_end_time)}
                      </p>
                    </TableCell>
                    <TableCell className="text-sm font-medium">
                      {formatCurrency(Number(b.total_amount))}
                    </TableCell>
                    <TableCell>
                      <div className="space-y-1">
                        <PaymentStatusBadge status={b.payment_status} />
                        <p className="text-[11px] text-muted-foreground">{b.payment_method}</p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <BookingStatusBadge status={b.booking_status} />
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
