"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  ArrowLeft,
  Landmark,
  MapPin,
  Minus,
  Phone,
  Plus,
  ShoppingBag,
  UtensilsCrossed,
  Zap,
} from "lucide-react";
import Link from "next/link";
import type { PrasadamItem, Temple } from "@/types/database";
import { formatCurrency } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";

export function TempleDetailsClient({
  temple,
  prasadamItems,
  isLoggedIn,
}: {
  temple: Temple;
  prasadamItems: PrasadamItem[];
  isLoggedIn: boolean;
}) {
  const router = useRouter();
  const [quantities, setQuantities] = useState<Record<string, number>>(() => {
    const init: Record<string, number> = {};
    for (const item of prasadamItems) init[item.id] = 1;
    return init;
  });
  const [busyKey, setBusyKey] = useState<string | null>(null);

  function updateQty(item: PrasadamItem, delta: number) {
    const maxAllowed = Math.min(item.max_order_quantity, item.stock_quantity);
    setQuantities((prev) => {
      const next = Math.max(1, Math.min(maxAllowed, (prev[item.id] || 1) + delta));
      return { ...prev, [item.id]: next };
    });
  }

  async function addToCart(item: PrasadamItem, buyNow = false, replaceCart = false) {
    if (!isLoggedIn) {
      toast.info("Please sign in to book prasadam");
      router.push(`/login?redirect=/temples/${temple.id}`);
      return;
    }

    const qty = quantities[item.id] || 1;
    setBusyKey(`${item.id}-${buyNow ? "buy" : "add"}`);

    try {
      const res = await fetch("/api/cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          templeId: temple.id,
          prasadamId: item.id,
          quantity: qty,
          replaceCart,
        }),
      });
      const data = await res.json();

      if (res.status === 409 && data.code === "DIFFERENT_TEMPLE") {
        // Clear previous temple cart and retry cleanly
        await addToCart(item, buyNow, true);
        return;
      }

      if (!res.ok) {
        toast.error(data.error || "Could not add item");
        return;
      }

      toast.success(`${item.name} (${qty}) added to cart`);
      if (buyNow) {
        router.push("/checkout");
      } else {
        router.refresh();
      }
    } finally {
      setBusyKey(null);
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <Link
          href="/temples"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Temples
        </Link>
      </div>

      {/* Temple Header Card */}
      <Card className="overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-5">
          <div className="lg:col-span-2 aspect-[16/10] lg:aspect-auto bg-muted min-h-[220px]">
            {temple.image_urls?.[0] ? (
              <img
                src={temple.image_urls[0]}
                alt={temple.name}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-secondary text-primary/40">
                <Landmark className="h-16 w-16" />
              </div>
            )}
          </div>
          <div className="lg:col-span-3 p-6 sm:p-8 flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-accent">
                <MapPin className="h-3.5 w-3.5" />
                {temple.location}
              </div>
              <h1 className="font-serif text-3xl font-bold text-foreground sm:text-4xl">
                {temple.name}
              </h1>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {temple.description}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 border-t border-border pt-4 text-sm">
              <div>
                <p className="text-xs font-medium text-muted-foreground">Temple Address</p>
                <p className="text-foreground">{temple.address}</p>
              </div>
              {temple.contact_phone && (
                <div>
                  <p className="text-xs font-medium text-muted-foreground">Counter Contact</p>
                  <p className="inline-flex items-center gap-1.5 text-foreground">
                    <Phone className="h-3.5 w-3.5 text-primary" />
                    {temple.contact_phone}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </Card>

      {/* Prasadam Menu */}
      <div className="space-y-4">
        <div>
          <h2 className="font-serif text-2xl font-bold text-foreground">Available Prasadam</h2>
          <p className="text-sm text-muted-foreground">
            Select quantities and add items to your cart for slot-based collection.
          </p>
        </div>

        {prasadamItems.length === 0 ? (
          <Card className="py-12 text-center">
            <p className="text-sm text-muted-foreground">
              No prasadam items are currently listed for this temple.
            </p>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {prasadamItems.map((item) => {
              const outOfStock = !item.is_available || item.stock_quantity <= 0;
              const maxAllowed = Math.min(item.max_order_quantity, item.stock_quantity);
              const qty = quantities[item.id] || 1;
              const lineTotal = Number(item.price) * qty;

              return (
                <Card key={item.id} className="overflow-hidden flex flex-col justify-between">
                  <div>
                    <div className="aspect-[16/10] bg-muted overflow-hidden relative">
                      {item.image_url ? (
                        <img
                          src={item.image_url}
                          alt={item.name}
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-secondary text-primary/40">
                          <UtensilsCrossed className="h-10 w-10" />
                        </div>
                      )}
                      <div className="absolute right-3 top-3">
                        <Badge variant={outOfStock ? "destructive" : "success"}>
                          {outOfStock ? "Unavailable" : "Available"}
                        </Badge>
                      </div>
                    </div>

                    <CardHeader className="pb-2">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-semibold text-lg text-foreground">{item.name}</h3>
                        <span className="font-bold text-primary whitespace-nowrap">
                          {formatCurrency(Number(item.price))}
                        </span>
                      </div>
                    </CardHeader>

                    <CardContent className="space-y-3 pb-4">
                      <p className="text-sm text-muted-foreground line-clamp-2">
                        {item.description}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Max per order: {item.max_order_quantity} • In stock: {item.stock_quantity}
                      </p>

                      {!outOfStock && (
                        <div className="flex items-center justify-between rounded-lg bg-muted/60 px-3 py-2">
                          <div className="flex items-center gap-2">
                            <Button
                              type="button"
                              variant="outline"
                              size="icon"
                              className="h-7 w-7"
                              onClick={() => updateQty(item, -1)}
                              disabled={qty <= 1}
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </Button>
                            <span className="w-6 text-center text-sm font-semibold">{qty}</span>
                            <Button
                              type="button"
                              variant="outline"
                              size="icon"
                              className="h-7 w-7"
                              onClick={() => updateQty(item, 1)}
                              disabled={qty >= maxAllowed}
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                          <div className="text-right">
                            <p className="text-[11px] text-muted-foreground">Total</p>
                            <p className="text-sm font-bold text-foreground">
                              {formatCurrency(lineTotal)}
                            </p>
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </div>

                  <CardFooter className="gap-2 pt-0">
                    <Button
                      variant="outline"
                      className="flex-1"
                      disabled={outOfStock || busyKey !== null}
                      isLoading={busyKey === `${item.id}-add`}
                      onClick={() => addToCart(item, false)}
                    >
                      <ShoppingBag className="h-4 w-4" />
                      Add to Cart
                    </Button>
                    <Button
                      className="flex-1"
                      disabled={outOfStock || busyKey !== null}
                      isLoading={busyKey === `${item.id}-buy`}
                      onClick={() => addToCart(item, true)}
                    >
                      <Zap className="h-4 w-4" />
                      Buy Now
                    </Button>
                  </CardFooter>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
