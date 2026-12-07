"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import {
  AlertCircle,
  Camera,
  CameraOff,
  CheckCircle2,
  QrCode,
  RefreshCw,
} from "lucide-react";
import type { Booking } from "@/types/database";
import { formatCurrency, formatDate, formatTimeRange } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { BookingStatusBadge, PaymentStatusBadge } from "@/components/shared/status-badge";

interface InspectedResult {
  booking: Booking;
  tokenUsed: boolean;
  tokenUsedAt: string | null;
}

export function QrScannerPanel() {
  const scannerRef = useRef<{ stop: () => Promise<void>; clear: () => void } | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [manualQr, setManualQr] = useState("");
  const [activeQr, setActiveQr] = useState("");
  const [inspecting, setInspecting] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [markCodPaid, setMarkCodPaid] = useState(false);
  const [result, setResult] = useState<InspectedResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (scannerRef.current) {
        scannerRef.current.stop().catch(() => {});
      }
    };
  }, []);

  async function inspectQr(qrData: string) {
    setInspecting(true);
    setErrorMsg(null);
    setResult(null);
    setActiveQr(qrData);
    setMarkCodPaid(false);

    try {
      const res = await fetch("/api/temple-admin/verify-qr", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ qrData, action: "inspect" }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Verification failed");
        toast.error(data.error || "Verification failed");
        return;
      }
      setResult(data as InspectedResult);
    } finally {
      setInspecting(false);
    }
  }

  async function startCamera() {
    try {
      const { Html5Qrcode } = await import("html5-qrcode");
      const qr = new Html5Qrcode("qr-reader-container");
      scannerRef.current = qr;
      setCameraActive(true);

      await qr.start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 240, height: 240 } },
        async (decodedText) => {
          await qr.stop();
          setCameraActive(false);
          scannerRef.current = null;
          await inspectQr(decodedText);
        },
        () => {}
      );
    } catch (err) {
      setCameraActive(false);
      toast.error(
        err instanceof Error ? err.message : "Unable to access device camera"
      );
    }
  }

  async function stopCamera() {
    if (scannerRef.current) {
      await scannerRef.current.stop().catch(() => {});
      scannerRef.current = null;
    }
    setCameraActive(false);
  }

  async function handleConfirmCollection() {
    if (!activeQr || !result) return;
    setCompleting(true);
    try {
      const res = await fetch("/api/temple-admin/verify-qr", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          qrData: activeQr,
          action: "complete",
          markCodPaid,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to complete collection");
        return;
      }
      toast.success(`Collection completed for ${result.booking.booking_reference}`);
      await inspectQr(activeQr);
    } finally {
      setCompleting(false);
    }
  }

  const booking = result?.booking;
  const canComplete =
    booking &&
    !result?.tokenUsed &&
    ["CONFIRMED", "RESCHEDULED"].includes(booking.booking_status) &&
    (booking.payment_status === "PAID" || (booking.payment_method === "COD" && markCodPaid));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-bold text-foreground">Counter QR Verification</h1>
        <p className="text-sm text-muted-foreground">
          Scan devotee booking QR codes to verify slot, payment, and mark prasadam collected.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <QrCode className="h-5 w-5 text-primary" />
              QR Scanner
            </CardTitle>
            <CardDescription>Use device camera or paste QR payload / token</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="overflow-hidden rounded-xl border border-border bg-muted/50">
              <div id="qr-reader-container" className="min-h-[260px] w-full" />
            </div>

            <div className="flex gap-2">
              {!cameraActive ? (
                <Button onClick={startCamera} className="flex-1">
                  <Camera className="h-4 w-4" />
                  Start Camera Scanner
                </Button>
              ) : (
                <Button variant="outline" onClick={stopCamera} className="flex-1">
                  <CameraOff className="h-4 w-4" />
                  Stop Camera
                </Button>
              )}
            </div>

            <div className="border-t border-border pt-4 space-y-2">
              <Label htmlFor="manualQr">Manual QR Payload / Verification Token</Label>
              <div className="flex gap-2">
                <Input
                  id="manualQr"
                  placeholder="Paste scanned QR text or token..."
                  value={manualQr}
                  onChange={(e) => setManualQr(e.target.value)}
                />
                <Button
                  variant="secondary"
                  isLoading={inspecting}
                  onClick={() => manualQr.trim() && inspectQr(manualQr.trim())}
                >
                  Verify
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Booking Verification Details</CardTitle>
            <CardDescription>Server-verified booking, slot, and payment status</CardDescription>
          </CardHeader>
          <CardContent>
            {inspecting && (
              <div className="py-12 text-center text-sm text-muted-foreground">
                Verifying booking QR code...
              </div>
            )}

            {!inspecting && errorMsg && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 flex items-start gap-3">
                <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">Verification Error</p>
                  <p>{errorMsg}</p>
                </div>
              </div>
            )}

            {!inspecting && !errorMsg && !booking && (
              <div className="py-12 text-center text-sm text-muted-foreground">
                Scan a devotee&apos;s QR code to inspect booking details.
              </div>
            )}

            {!inspecting && booking && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                  <div>
                    <p className="font-mono text-base font-bold text-primary">
                      {booking.booking_reference}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {booking.customer?.full_name} • {booking.customer?.phone || booking.customer?.email}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <BookingStatusBadge status={booking.booking_status} />
                    <PaymentStatusBadge status={booking.payment_status} />
                  </div>
                </div>

                {result?.tokenUsed && (
                  <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                    This QR code was already redeemed
                    {result.tokenUsedAt ? ` on ${new Date(result.tokenUsedAt).toLocaleString()}` : ""}.
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <p className="text-xs text-muted-foreground">Collection Date</p>
                    <p className="font-medium">{formatDate(booking.collection_date)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Collection Slot</p>
                    <p className="font-medium">
                      {formatTimeRange(booking.collection_start_time, booking.collection_end_time)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Payment Method</p>
                    <p className="font-medium">{booking.payment_method}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Total Amount</p>
                    <p className="font-semibold text-primary">
                      {formatCurrency(Number(booking.total_amount))}
                    </p>
                  </div>
                </div>

                <div className="rounded-lg bg-muted/50 p-3 space-y-1.5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Prasadam Items
                  </p>
                  {booking.booking_items?.map((item) => (
                    <div key={item.id} className="flex justify-between text-sm">
                      <span>
                        {item.prasadam_name} × {item.quantity}
                      </span>
                      <span className="font-medium">{formatCurrency(Number(item.subtotal))}</span>
                    </div>
                  ))}
                </div>

                {booking.payment_method === "COD" &&
                  booking.payment_status === "PENDING" &&
                  !result?.tokenUsed && (
                    <label className="flex items-center gap-2.5 rounded-lg border border-amber-200 bg-amber-50/70 p-3 text-sm cursor-pointer">
                      <input
                        type="checkbox"
                        checked={markCodPaid}
                        onChange={(e) => setMarkCodPaid(e.target.checked)}
                        className="h-4 w-4"
                      />
                      <span>
                        Confirm cash payment of{" "}
                        <strong>{formatCurrency(Number(booking.total_amount))}</strong> received at
                        counter
                      </span>
                    </label>
                  )}

                <div className="flex gap-2 pt-2">
                  <Button
                    className="flex-1"
                    disabled={!canComplete}
                    isLoading={completing}
                    onClick={handleConfirmCollection}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    {completing ? "Confirming Collection..." : "Confirm Collection"}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setResult(null);
                      setErrorMsg(null);
                      setManualQr("");
                    }}
                  >
                    <RefreshCw className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
