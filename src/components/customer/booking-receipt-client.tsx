"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft, CalendarClock, CheckCircle2, Download, History, QrCode } from "lucide-react";
import type { Booking } from "@/types/database";
import { formatCurrency, formatDate, formatTimeRange } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { BookingStatusBadge, PaymentStatusBadge } from "@/components/shared/status-badge";

export function BookingReceiptClient({
  booking,
  paymentQrDataUrl,
}: {
  booking: Booking;
  paymentQrDataUrl: string | null;
}) {
  const router = useRouter();
  const [txRef, setTxRef] = useState("");
  const [confirmingPay, setConfirmingPay] = useState(false);
  const [qrUrl, setQrUrl] = useState<string | null>(null);
  const [loadingQr, setLoadingQr] = useState(false);

  const needsPayment =
    booking.payment_method === "ONLINE_QR" && booking.payment_status === "PENDING";

  useEffect(() => {
    if (needsPayment) return;
    let active = true;
    setLoadingQr(true);
    fetch(`/api/bookings/${booking.id}/qr`)
      .then((r) => r.json())
      .then((data) => {
        if (active && data.qrDataUrl) setQrUrl(data.qrDataUrl);
      })
      .finally(() => {
        if (active) setLoadingQr(false);
      });
    return () => {
      active = false;
    };
  }, [booking.id, needsPayment]);

  async function handleConfirmPayment(e: React.FormEvent) {
    e.preventDefault();
    if (!txRef.trim()) return;
    setConfirmingPay(true);
    try {
      const res = await fetch(`/api/bookings/${booking.id}/confirm-payment`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transactionRef: txRef.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Payment confirmation failed");
        return;
      }
      toast.success("Payment recorded! Generating your booking QR receipt.");
      router.refresh();
    } finally {
      setConfirmingPay(false);
    }
  }

  function handleDownloadQr() {
    if (!qrUrl) return;
    const link = document.createElement("a");
    link.href = qrUrl;
    link.download = `${booking.booking_reference}-QR.png`;
    link.click();
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Dashboard
        </Link>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-accent">
            Booking Receipt
          </p>
          <h1 className="font-mono text-2xl sm:text-3xl font-bold text-foreground">
            {booking.booking_reference}
          </h1>
          <p className="text-sm text-muted-foreground">{booking.temple?.name}</p>
        </div>
        <div className="flex items-center gap-2">
          <BookingStatusBadge status={booking.booking_status} />
          <PaymentStatusBadge status={booking.payment_status} />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {/* QR Section: Payment QR OR Collection QR */}
        <Card>
          {needsPayment ? (
            <>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <QrCode className="h-5 w-5 text-primary" />
                  Complete Online QR Payment
                </CardTitle>
                <CardDescription>
                  Scan the payment QR below using your UPI app, then enter your transaction reference.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {paymentQrDataUrl && (
                  <div className="flex flex-col items-center rounded-xl border border-border bg-white p-4">
                    <img src={paymentQrDataUrl} alt="Payment QR" className="h-52 w-52" />
                    <p className="mt-2 text-sm font-bold text-primary">
                      Payable: {formatCurrency(Number(booking.total_amount))}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Ref: {booking.booking_reference}
                    </p>
                  </div>
                )}

                <form onSubmit={handleConfirmPayment} className="space-y-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="txRef">UPI / Transaction Reference Number</Label>
                    <Input
                      id="txRef"
                      placeholder="e.g. UPI1234567890"
                      value={txRef}
                      onChange={(e) => setTxRef(e.target.value)}
                      required
                    />
                  </div>
                  <Button type="submit" className="w-full" isLoading={confirmingPay}>
                    <CheckCircle2 className="h-4 w-4" />
                    {confirmingPay ? "Confirming Payment..." : "Confirm Payment"}
                  </Button>
                </form>
              </CardContent>
            </>
          ) : (
            <>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <QrCode className="h-5 w-5 text-primary" />
                  Collection Verification QR
                </CardTitle>
                <CardDescription>
                  Present this QR code at the temple prasadam counter during your slot.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col items-center space-y-4">
                {loadingQr ? (
                  <div className="h-56 w-56 animate-pulse rounded-xl bg-muted" />
                ) : qrUrl ? (
                  <div className="rounded-xl border border-border bg-white p-4 shadow-xs">
                    <img src={qrUrl} alt="Booking Verification QR" className="h-52 w-52" />
                  </div>
                ) : (
                  <p className="text-sm text-destructive">Unable to load QR code.</p>
                )}

                {qrUrl && (
                  <Button variant="outline" className="w-full" onClick={handleDownloadQr}>
                    <Download className="h-4 w-4" />
                    Download QR Receipt
                  </Button>
                )}
              </CardContent>
            </>
          )}
        </Card>

        {/* Booking Details */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <CalendarClock className="h-4 w-4 text-primary" />
                Assigned Collection Slot
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <p className="font-semibold text-base text-foreground">
                {formatDate(booking.collection_date)}
              </p>
              <p className="text-primary font-medium">
                {formatTimeRange(booking.collection_start_time, booking.collection_end_time)}
              </p>
              <p className="text-xs text-muted-foreground">{booking.temple?.address}</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Order Items</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              {booking.booking_items?.map((item) => (
                <div key={item.id} className="flex justify-between">
                  <span>
                    {item.prasadam_name} × {item.quantity}
                  </span>
                  <span className="font-medium">{formatCurrency(Number(item.subtotal))}</span>
                </div>
              ))}
              <div className="border-t border-border pt-3 flex justify-between font-bold text-base">
                <span>Total ({booking.payment_method})</span>
                <span className="text-primary">
                  {formatCurrency(Number(booking.total_amount))}
                </span>
              </div>
            </CardContent>
          </Card>

          {booking.booking_rescheduling_history &&
            booking.booking_rescheduling_history.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <History className="h-4 w-4 text-amber-700" />
                    Rescheduling History
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-xs">
                  {booking.booking_rescheduling_history.map((h) => (
                    <div key={h.id} className="rounded-lg bg-muted/60 p-3 space-y-1">
                      <p className="font-semibold text-foreground">{h.reason}</p>
                      <p className="text-muted-foreground">
                        From: {formatDate(h.previous_date)} (
                        {formatTimeRange(h.previous_start_time, h.previous_end_time)})
                      </p>
                      <p className="text-primary font-medium">
                        To: {formatDate(h.new_date)} (
                        {formatTimeRange(h.new_start_time, h.new_end_time)})
                      </p>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}
        </div>
      </div>
    </div>
  );
}
