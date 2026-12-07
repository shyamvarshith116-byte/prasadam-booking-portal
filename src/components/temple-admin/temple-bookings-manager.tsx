"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { CalendarClock, Search } from "lucide-react";
import type { Booking, TimeSlot } from "@/types/database";
import { formatCurrency, formatDate, formatTimeRange } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { BookingStatusBadge, PaymentStatusBadge } from "@/components/shared/status-badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export function TempleBookingsManager({
  bookings,
  availableSlots,
}: {
  bookings: Booking[];
  availableSlots: TimeSlot[];
}) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [paymentFilter, setPaymentFilter] = useState("ALL");
  const [rescheduleTarget, setRescheduleTarget] = useState<Booking | null>(null);
  const [newSlotId, setNewSlotId] = useState("");
  const [reason, setReason] = useState("Manual counter rescheduling");
  const [submitting, setSubmitting] = useState(false);

  const filtered = bookings.filter((b) => {
    const matchesSearch =
      b.booking_reference.toLowerCase().includes(search.toLowerCase()) ||
      (b.customer?.full_name || "").toLowerCase().includes(search.toLowerCase());
    const matchesDate = !dateFilter || b.collection_date === dateFilter;
    const matchesStatus = statusFilter === "ALL" || b.booking_status === statusFilter;
    const matchesPayment = paymentFilter === "ALL" || b.payment_status === paymentFilter;
    return matchesSearch && matchesDate && matchesStatus && matchesPayment;
  });

  async function handleManualReschedule(e: React.FormEvent) {
    e.preventDefault();
    if (!rescheduleTarget || !newSlotId) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/temple-admin/reschedule", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookingId: rescheduleTarget.id,
          newSlotId,
          reason,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to reschedule");
        return;
      }
      toast.success("Booking rescheduled and devotee notified");
      setRescheduleTarget(null);
      router.refresh();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-bold text-foreground">Temple Bookings</h1>
        <p className="text-sm text-muted-foreground">
          Search, filter, and manually reschedule exceptional bookings for your temple.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Booking ref or devotee..."
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Input type="date" value={dateFilter} onChange={(e) => setDateFilter(e.target.value)} />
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
                <TableHead>Devotee</TableHead>
                <TableHead>Collection Slot</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Payment</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="py-10 text-center text-muted-foreground">
                    No bookings found.
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((b) => (
                  <TableRow key={b.id}>
                    <TableCell className="font-mono text-xs font-semibold">
                      {b.booking_reference}
                      {b.reschedule_count > 0 && (
                        <div className="text-[11px] font-sans font-normal text-amber-700">
                          Rescheduled ×{b.reschedule_count}
                        </div>
                      )}
                    </TableCell>
                    <TableCell>
                      <p className="text-sm font-medium">{b.customer?.full_name}</p>
                      <p className="text-xs text-muted-foreground">{b.customer?.phone || b.customer?.email}</p>
                    </TableCell>
                    <TableCell>
                      <p className="text-sm">{formatDate(b.collection_date)}</p>
                      <p className="text-xs text-muted-foreground">
                        {formatTimeRange(b.collection_start_time, b.collection_end_time)}
                      </p>
                    </TableCell>
                    <TableCell className="font-medium">
                      {formatCurrency(Number(b.total_amount))}
                    </TableCell>
                    <TableCell>
                      <PaymentStatusBadge status={b.payment_status} />
                    </TableCell>
                    <TableCell>
                      <BookingStatusBadge status={b.booking_status} />
                    </TableCell>
                    <TableCell className="text-right">
                      {["CONFIRMED", "RESCHEDULED", "MISSED"].includes(b.booking_status) && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setRescheduleTarget(b);
                            setNewSlotId(availableSlots[0]?.id || "");
                          }}
                        >
                          <CalendarClock className="h-3.5 w-3.5" />
                          Reschedule
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={!!rescheduleTarget} onOpenChange={(o) => !o && setRescheduleTarget(null)}>
        <DialogHeader>
          <DialogTitle>Manual Slot Reschedule</DialogTitle>
          <DialogDescription>
            Assign a new collection slot for {rescheduleTarget?.booking_reference}.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleManualReschedule} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Target Collection Slot</Label>
            <Select value={newSlotId} onChange={(e) => setNewSlotId(e.target.value)} required>
              {availableSlots.map((s) => (
                <option key={s.id} value={s.id}>
                  {formatDate(s.slot_date)} • {formatTimeRange(s.start_time, s.end_time)} (
                  {s.max_capacity - s.booked_count} left)
                </option>
              ))}
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Reason</Label>
            <Input value={reason} onChange={(e) => setReason(e.target.value)} required />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setRescheduleTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={submitting} disabled={!newSlotId}>
              Confirm Reschedule
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
