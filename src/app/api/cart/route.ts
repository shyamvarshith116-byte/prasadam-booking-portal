import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ cart: null, items: [] });
  }

  const { data: cart } = await supabase
    .from("carts")
    .select("*, temple:temples(id, name, location), cart_items(*, prasadam:prasadam_items(*))")
    .eq("customer_id", user.id)
    .single();

  return NextResponse.json({ cart: cart ?? null });
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Please sign in to add items to your cart" }, { status: 401 });
  }

  const { templeId, prasadamId, quantity, replaceCart } = await request.json();
  if (!templeId || !prasadamId || !quantity || quantity < 1) {
    return NextResponse.json({ error: "Invalid cart item data" }, { status: 400 });
  }

  // Validate prasadam item on server
  const { data: item } = await supabase
    .from("prasadam_items")
    .select("*")
    .eq("id", prasadamId)
    .eq("temple_id", templeId)
    .single();

  if (!item || !item.is_available) {
    return NextResponse.json({ error: "Prasadam item is unavailable" }, { status: 400 });
  }

  if (quantity > item.max_order_quantity || quantity > item.stock_quantity) {
    return NextResponse.json(
      { error: `Maximum allowed quantity is ${Math.min(item.max_order_quantity, item.stock_quantity)}` },
      { status: 400 }
    );
  }

  let { data: cart } = await supabase
    .from("carts")
    .select("*")
    .eq("customer_id", user.id)
    .single();

  if (!cart) {
    const { data: newCart, error: cartErr } = await supabase
      .from("carts")
      .insert({ customer_id: user.id, temple_id: templeId })
      .select()
      .single();
    if (cartErr) return NextResponse.json({ error: cartErr.message }, { status: 400 });
    cart = newCart;
  } else if (cart.temple_id && cart.temple_id !== templeId) {
    if (!replaceCart) {
      return NextResponse.json(
        {
          error: "Your cart contains items from another temple. Clear cart to switch temples?",
          code: "DIFFERENT_TEMPLE",
        },
        { status: 409 }
      );
    }
    await supabase.from("cart_items").delete().eq("cart_id", cart.id);
    await supabase.from("carts").update({ temple_id: templeId }).eq("id", cart.id);
  } else if (!cart.temple_id) {
    await supabase.from("carts").update({ temple_id: templeId }).eq("id", cart.id);
  }

  const { data: existing } = await supabase
    .from("cart_items")
    .select("*")
    .eq("cart_id", cart.id)
    .eq("prasadam_id", prasadamId)
    .single();

  if (existing) {
    const nextQty = Math.min(existing.quantity + quantity, item.max_order_quantity, item.stock_quantity);
    await supabase
      .from("cart_items")
      .update({ quantity: nextQty })
      .eq("id", existing.id);
  } else {
    await supabase.from("cart_items").insert({
      cart_id: cart.id,
      prasadam_id: prasadamId,
      quantity,
    });
  }

  return NextResponse.json({ success: true });
}

export async function PATCH(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { cartItemId, quantity } = await request.json();
  if (!cartItemId) return NextResponse.json({ error: "cartItemId required" }, { status: 400 });

  if (quantity <= 0) {
    await supabase.from("cart_items").delete().eq("id", cartItemId);
  } else {
    await supabase.from("cart_items").update({ quantity }).eq("id", cartItemId);
  }

  return NextResponse.json({ success: true });
}

export async function DELETE(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const itemId = searchParams.get("itemId");

  if (itemId) {
    await supabase.from("cart_items").delete().eq("id", itemId);
  } else {
    const { data: cart } = await supabase
      .from("carts")
      .select("id")
      .eq("customer_id", user.id)
      .single();
    if (cart) {
      await supabase.from("cart_items").delete().eq("cart_id", cart.id);
      await supabase.from("carts").update({ temple_id: null }).eq("id", cart.id);
    }
  }

  return NextResponse.json({ success: true });
}
