"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";

export interface CartItemRow {
  id: string;
  quantity: number;
  prasadam: {
    id: string;
    name: string;
    price: number;
    max_order_quantity: number;
    stock_quantity: number;
    is_available: boolean;
    image_url: string | null;
  };
}

export function CartClient({
  temple,
  initialItems,
}: {
  temple: { id: string; name: string; location: string } | null;
  initialItems: CartItemRow[];
}) {
  const router = useRouter();
  const [items, setItems] = useState<CartItemRow[]>(initialItems);
  const [busyId, setBusyId] = useState<string | null>(null);

  const subtotal = items.reduce(
    (sum, row) => sum + Number(row.prasadam.price) * row.quantity,
    0
  );

  async function updateQty(row: CartItemRow, nextQty: number) {
    const maxAllowed = Math.min(row.prasadam.max_order_quantity, row.prasadam.stock_quantity);
    if (nextQty > maxAllowed) {
      toast.error(`Maximum allowed is ${maxAllowed}`);
      return;
    }

    setBusyId(row.id);
    try {
      const res = await fetch("/api/cart", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cartItemId: row.id, quantity: nextQty }),
      });
      if (!res.ok) {
        toast.error("Failed to update quantity");
        return;
      }
      if (nextQty <= 0) {
        setItems((prev) => prev.filter((i) => i.id !== row.id));
      } else {
        setItems((prev) =>
          prev.map((i) => (i.id === row.id ? { ...i, quantity: nextQty } : i))
        );
      }
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function removeItem(itemId: string) {
    setBusyId(itemId);
    try {
      await fetch(`/api/cart?itemId=${itemId}`, { method: "DELETE" });
      setItems((prev) => prev.filter((i) => i.id !== itemId));
      toast.success("Item removed");
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  if (!temple || items.length === 0) {
    return (
      <Card className="py-16 text-center max-w-xl mx-auto">
        <CardContent className="space-y-4">
          <ShoppingBag className="mx-auto h-12 w-12 text-muted-foreground/50" />
          <div className="space-y-1">
            <h2 className="font-serif text-2xl font-bold">Your Cart is Empty</h2>
            <p className="text-sm text-muted-foreground">
              Browse participating temples to select prasadam for collection.
            </p>
          </div>
          <Link href="/temples" className={buttonVariants()}>
            Browse Temples
          </Link>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <div className="lg:col-span-2 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-serif text-3xl font-bold text-foreground">Your Cart</h1>
            <p className="text-sm text-muted-foreground">
              Selected Temple: <span className="font-medium text-foreground">{temple.name}</span> ({temple.location})
            </p>
          </div>
          <Link
            href={`/temples/${temple.id}`}
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            Add More Items
          </Link>
        </div>

        <Card>
          <CardContent className="divide-y divide-border p-0">
            {items.map((row) => (
              <div
                key={row.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5"
              >
                <div>
                  <p className="font-semibold text-foreground">{row.prasadam.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {formatCurrency(Number(row.prasadam.price))} each • Max{" "}
                    {row.prasadam.max_order_quantity}
                  </p>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-4">
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-8 w-8"
                      disabled={busyId === row.id}
                      onClick={() => updateQty(row, row.quantity - 1)}
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </Button>
                    <span className="w-7 text-center text-sm font-semibold">{row.quantity}</span>
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-8 w-8"
                      disabled={busyId === row.id}
                      onClick={() => updateQty(row, row.quantity + 1)}
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </Button>
                  </div>

                  <p className="w-24 text-right font-semibold">
                    {formatCurrency(Number(row.prasadam.price) * row.quantity)}
                  </p>

                  <Button
                    variant="ghost"
                    size="icon"
                    disabled={busyId === row.id}
                    onClick={() => removeItem(row.id)}
                    aria-label="Remove item"
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <div>
        <Card>
          <CardHeader>
            <CardTitle>Order Summary</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex justify-between text-muted-foreground">
              <span>Subtotal ({items.reduce((s, i) => s + i.quantity, 0)} items)</span>
              <span>{formatCurrency(subtotal)}</span>
            </div>
            <div className="flex justify-between text-muted-foreground">
              <span>Slot Reservation Fee</span>
              <span>Free</span>
            </div>
            <div className="border-t border-border pt-3 flex justify-between text-base font-bold">
              <span>Total</span>
              <span className="text-primary">{formatCurrency(subtotal)}</span>
            </div>
          </CardContent>
          <CardFooter>
            <Link href="/checkout" className={cn(buttonVariants({ size: "lg" }), "w-full")}>
              Proceed to Checkout
              <ArrowRight className="h-4 w-4" />
            </Link>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}
