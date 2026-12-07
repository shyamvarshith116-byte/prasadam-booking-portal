"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Banknote, CalendarClock, CheckCircle2, QrCode } from "lucide-react";
import type { PaymentMethod, Profile, TimeSlot } from "@/types/database";
import type { CartItemRow } from "@/components/customer/cart-client";
import { formatCurrency, formatDate, formatTimeRange, isSlotCompleted } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export function CheckoutClient({
  customer,
  temple,
  items,
  slots,
}: {
  customer: Profile;
  temple: { id: string; name: string; location: string };
  items: CartItemRow[];
  slots: TimeSlot[];
}) {
  const router = useRouter();
  const [nowMs, setNowMs] = useState<number | null>(null);

  useEffect(() => {
    const syncTimeout = setTimeout(() => setNowMs(Date.now()), 0);
    const interval = setInterval(() => setNowMs(Date.now()), 15_000);
    return () => {
      clearTimeout(syncTimeout);
      clearInterval(interval);
    };
  }, []);

  const activeSlots = useMemo(
    () => (nowMs === null ? slots : slots.filter((s) => !isSlotCompleted(s, nowMs))),
    [slots, nowMs]
  );

  const availableDates = useMemo(() => {
    const set = new Set(activeSlots.map((s) => s.slot_date));
    return Array.from(set).sort();
  }, [activeSlots]);

  const [selectedDate, setSelectedDate] = useState(availableDates[0] || "");
  const [selectedSlotId, setSelectedSlotId] = useState(() => {
    const first = activeSlots.find((s) => s.slot_date === (availableDates[0] || ""));
    return first?.id || "";
  });
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("COD");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const effectiveDate = availableDates.includes(selectedDate)
    ? selectedDate
    : availableDates[0] || "";

  const slotsForDate = useMemo(
    () => activeSlots.filter((s) => s.slot_date === effectiveDate),
    [activeSlots, effectiveDate]
  );

  const selectedSlot = activeSlots.find((s) => s.id === selectedSlotId) || null;
  const effectiveSlotId = selectedSlot ? selectedSlot.id : slotsForDate[0]?.id || "";
  const effectiveSelectedSlot = activeSlots.find((s) => s.id === effectiveSlotId) || null;
  const totalAmount = items.reduce(
    (sum, i) => sum + Number(i.prasadam.price) * i.quantity,
    0
  );

  function handleDateChange(date: string) {
    setSelectedDate(date);
    const firstSlot = activeSlots.find((s) => s.slot_date === date);
    setSelectedSlotId(firstSlot?.id || "");
  }

  async function handlePlaceOrder() {
    if (!effectiveSlotId || !effectiveSelectedSlot) {
      toast.error("Please select a collection time slot");
      return;
    }

    if (isSlotCompleted(effectiveSelectedSlot)) {
      setTimeout(() => setNowMs(Date.now()), 0);
      toast.error("This time slot has already completed. Please select an upcoming slot.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          templeId: temple.id,
          timeSlotId: effectiveSlotId,
          paymentMethod,
          notes: notes.trim() || undefined,
          items: items.map((i) => ({
            prasadamId: i.prasadam.id,
            quantity: i.quantity,
          })),
          clearCart: true,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to place booking");
        return;
      }

      toast.success(`Booking ${data.bookingReference} confirmed!`);
      router.push(`/bookings/${data.bookingId}`);
      router.refresh();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <div className="lg:col-span-2 space-y-6">
        <div>
          <h1 className="font-serif text-3xl font-bold text-foreground">Checkout</h1>
          <p className="text-sm text-muted-foreground">
            Select your collection time slot and payment method for {temple.name}.
          </p>
        </div>

        {/* Customer Details */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Devotee Details</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
            <div>
              <p className="text-xs text-muted-foreground">Name</p>
              <p className="font-medium">{customer.full_name}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Email</p>
              <p className="font-medium">{customer.email}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Phone</p>
              <p className="font-medium">{customer.phone || "Not provided"}</p>
            </div>
          </CardContent>
        </Card>

        {/* Time Slot Selection */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <CalendarClock className="h-4 w-4 text-primary" />
              Select Collection Date & Time Slot
            </CardTitle>
            <CardDescription>
              Only slots with available counter capacity are shown.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {availableDates.length === 0 ? (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                No upcoming collection slots are currently available at this temple. Please check back later.
              </div>
            ) : (
              <>
                <div className="space-y-2">
                  <Label>Collection Date</Label>
                  <div className="flex flex-wrap gap-2">
                    {availableDates.map((date) => (
                      <button
                        key={date}
                        type="button"
                        onClick={() => handleDateChange(date)}
                        className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
                          effectiveDate === date
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border bg-card text-foreground hover:bg-muted"
                        }`}
                      >
                        {formatDate(date)}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Available Time Slots</Label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {slotsForDate.map((slot) => {
                      const remaining = slot.max_capacity - slot.booked_count;
                      const isSelected = effectiveSlotId === slot.id;
                      return (
                        <button
                          key={slot.id}
                          type="button"
                          onClick={() => setSelectedSlotId(slot.id)}
                          className={`flex items-center justify-between rounded-xl border p-3.5 text-left transition-colors cursor-pointer ${
                            isSelected
                              ? "border-primary bg-primary/5 ring-1 ring-primary"
                              : "border-border bg-card hover:bg-muted/50"
                          }`}
                        >
                          <div>
                            <p className="text-sm font-semibold text-foreground">
                              {formatTimeRange(slot.start_time, slot.end_time)}
                            </p>
                            <p className="text-xs text-emerald-700 font-medium">
                              {remaining} {remaining === 1 ? "slot" : "slots"} remaining
                            </p>
                          </div>
                          {isSelected && <CheckCircle2 className="h-5 w-5 text-primary" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* Payment Method */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Payment Method</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setPaymentMethod("COD")}
              className={`flex items-start gap-3 rounded-xl border p-4 text-left transition-colors cursor-pointer ${
                paymentMethod === "COD"
                  ? "border-primary bg-primary/5 ring-1 ring-primary"
                  : "border-border hover:bg-muted/50"
              }`}
            >
              <Banknote className="h-5 w-5 text-primary mt-0.5" />
              <div>
                <p className="text-sm font-semibold">Cash on Delivery (Counter Pay)</p>
                <p className="text-xs text-muted-foreground">
                  Pay at the temple counter when collecting your prasadam.
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setPaymentMethod("ONLINE_QR")}
              className={`flex items-start gap-3 rounded-xl border p-4 text-left transition-colors cursor-pointer ${
                paymentMethod === "ONLINE_QR"
                  ? "border-primary bg-primary/5 ring-1 ring-primary"
                  : "border-border hover:bg-muted/50"
              }`}
            >
              <QrCode className="h-5 w-5 text-primary mt-0.5" />
              <div>
                <p className="text-sm font-semibold">Online QR Payment</p>
                <p className="text-xs text-muted-foreground">
                  Scan temple payment QR and confirm your reference before pickup.
                </p>
              </div>
            </button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Special Notes (Optional)</CardTitle>
          </CardHeader>
          <CardContent>
            <Textarea
              placeholder="Any collection instructions..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </CardContent>
        </Card>
      </div>

      {/* Order Summary */}
      <div>
        <Card className="sticky top-24">
          <CardHeader>
            <CardTitle>Booking Summary</CardTitle>
            <CardDescription>{temple.name}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2 text-sm">
              {items.map((row) => (
                <div key={row.id} className="flex justify-between">
                  <span className="text-muted-foreground">
                    {row.prasadam.name} × {row.quantity}
                  </span>
                  <span className="font-medium">
                    {formatCurrency(Number(row.prasadam.price) * row.quantity)}
                  </span>
                </div>
              ))}
            </div>

            {effectiveSelectedSlot && (
              <div className="rounded-lg bg-muted/60 p-3 text-xs space-y-1">
                <p className="font-semibold text-foreground">Assigned Collection Slot</p>
                <p>{formatDate(effectiveSelectedSlot.slot_date)}</p>
                <p className="font-medium text-primary">
                  {formatTimeRange(effectiveSelectedSlot.start_time, effectiveSelectedSlot.end_time)}
                </p>
              </div>
            )}

            <div className="border-t border-border pt-3 flex justify-between text-base font-bold">
              <span>Total Payable</span>
              <span className="text-primary">{formatCurrency(totalAmount)}</span>
            </div>

            <Button
              className="w-full"
              size="lg"
              disabled={!effectiveSlotId || submitting}
              isLoading={submitting}
              onClick={handlePlaceOrder}
            >
              {submitting ? "Processing Order..." : "Confirm Booking"}
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
