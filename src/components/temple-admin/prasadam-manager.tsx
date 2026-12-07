"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Edit, Plus, Trash2, Upload, UtensilsCrossed } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { prasadamSchema } from "@/lib/validations";
import { formatCurrency } from "@/lib/utils";
import type { z } from "zod";
import type { PrasadamItem } from "@/types/database";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

type PrasadamForm = z.input<typeof prasadamSchema>;

export function PrasadamManager({
  templeId,
  initialItems,
}: {
  templeId: string;
  initialItems: PrasadamItem[];
}) {
  const router = useRouter();
  const [items, setItems] = useState<PrasadamItem[]>(initialItems);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<PrasadamItem | null>(null);
  const [imageUrl, setImageUrl] = useState<string>("");
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const form = useForm<PrasadamForm>({
    resolver: zodResolver(prasadamSchema),
    defaultValues: {
      isAvailable: true,
      maxOrderQuantity: 10,
      stockQuantity: 100,
    },
  });

  function openCreate() {
    setEditingItem(null);
    setImageUrl("");
    form.reset({
      name: "",
      description: "",
      price: 50,
      maxOrderQuantity: 10,
      stockQuantity: 100,
      isAvailable: true,
    });
    setDialogOpen(true);
  }

  function openEdit(item: PrasadamItem) {
    setEditingItem(item);
    setImageUrl(item.image_url || "");
    form.reset({
      name: item.name,
      description: item.description,
      price: Number(item.price),
      maxOrderQuantity: item.max_order_quantity,
      stockQuantity: item.stock_quantity,
      isAvailable: item.is_available,
    });
    setDialogOpen(true);
  }

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", "prasadam");
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Upload failed");
        return;
      }
      setImageUrl(data.url);
      toast.success("Image uploaded");
    } finally {
      setUploading(false);
    }
  }

  async function onSubmit(values: PrasadamForm) {
    setSaving(true);
    try {
      const supabase = createClient();
      const parsed = prasadamSchema.parse(values);
      const payload = {
        temple_id: templeId,
        name: parsed.name,
        description: parsed.description,
        price: parsed.price,
        max_order_quantity: parsed.maxOrderQuantity,
        stock_quantity: parsed.stockQuantity,
        is_available: parsed.isAvailable,
        image_url: imageUrl || null,
      };

      if (editingItem) {
        const { data, error } = await supabase
          .from("prasadam_items")
          .update(payload)
          .eq("id", editingItem.id)
          .select()
          .single();

        if (error) {
          toast.error(error.message);
          return;
        }
        setItems((prev) => prev.map((i) => (i.id === editingItem.id ? (data as PrasadamItem) : i)));
        toast.success("Prasadam updated");
      } else {
        const { data, error } = await supabase
          .from("prasadam_items")
          .insert(payload)
          .select()
          .single();

        if (error) {
          toast.error(error.message);
          return;
        }
        setItems((prev) => [data as PrasadamItem, ...prev]);
        toast.success("Prasadam added");
      }

      setDialogOpen(false);
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function toggleAvailability(item: PrasadamItem) {
    setBusyId(item.id);
    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("prasadam_items")
        .update({ is_available: !item.is_available })
        .eq("id", item.id)
        .select()
        .single();

      if (error) {
        toast.error(error.message);
        return;
      }
      setItems((prev) => prev.map((i) => (i.id === item.id ? (data as PrasadamItem) : i)));
      toast.success(data.is_available ? "Marked available" : "Marked unavailable");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(item: PrasadamItem) {
    setBusyId(item.id);
    try {
      const supabase = createClient();
      const { error } = await supabase.from("prasadam_items").delete().eq("id", item.id);
      if (error) {
        toast.error("Cannot delete prasadam linked to existing bookings. Mark it unavailable instead.");
        return;
      }
      setItems((prev) => prev.filter((i) => i.id !== item.id));
      toast.success("Prasadam deleted");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-serif text-3xl font-bold text-foreground">Prasadam Menu & Inventory</h1>
          <p className="text-sm text-muted-foreground">
            Manage available prasadam items, pricing, max order limits, and daily stock.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" />
          Add Prasadam
        </Button>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Prasadam</TableHead>
                <TableHead>Price</TableHead>
                <TableHead>Stock</TableHead>
                <TableHead>Max / Order</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="py-10 text-center text-muted-foreground">
                    No prasadam items added yet.
                  </TableCell>
                </TableRow>
              ) : (
                items.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-muted text-primary overflow-hidden">
                          {item.image_url ? (
                            <img
                              src={item.image_url}
                              alt={item.name}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <UtensilsCrossed className="h-5 w-5" />
                          )}
                        </div>
                        <div>
                          <p className="font-medium text-foreground">{item.name}</p>
                          <p className="text-xs text-muted-foreground line-clamp-1">
                            {item.description}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="font-medium">{formatCurrency(Number(item.price))}</TableCell>
                    <TableCell>{item.stock_quantity}</TableCell>
                    <TableCell>{item.max_order_quantity}</TableCell>
                    <TableCell>
                      <Badge variant={item.is_available ? "success" : "secondary"}>
                        {item.is_available ? "Available" : "Unavailable"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button variant="outline" size="sm" onClick={() => openEdit(item)}>
                          <Edit className="h-3.5 w-3.5" />
                          Edit
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          isLoading={busyId === item.id}
                          onClick={() => toggleAvailability(item)}
                        >
                          {item.is_available ? "Disable" : "Enable"}
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          disabled={busyId === item.id}
                          onClick={() => handleDelete(item)}
                          aria-label="Delete prasadam"
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogHeader>
          <DialogTitle>{editingItem ? "Edit Prasadam" : "Add New Prasadam"}</DialogTitle>
          <DialogDescription>Configure item details, pricing, and inventory limits.</DialogDescription>
        </DialogHeader>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Item Name</Label>
            <Input placeholder="Tirupati Laddu" {...form.register("name")} />
            {form.formState.errors.name && (
              <p className="text-xs text-destructive">{form.formState.errors.name.message}</p>
            )}
          </div>
          <div className="space-y-1.5">
            <Label>Description</Label>
            <Textarea placeholder="Traditional ghee-prepared laddu prasadam..." {...form.register("description")} />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label>Price (INR)</Label>
              <Input type="number" step="0.01" {...form.register("price")} />
            </div>
            <div className="space-y-1.5">
              <Label>Max / Order</Label>
              <Input type="number" {...form.register("maxOrderQuantity")} />
            </div>
            <div className="space-y-1.5">
              <Label>Stock Qty</Label>
              <Input type="number" {...form.register("stockQuantity")} />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-border px-3 py-2 text-xs font-medium hover:bg-muted">
              <Upload className="h-3.5 w-3.5" />
              {uploading ? "Uploading..." : "Upload Image"}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={handleImageUpload}
                disabled={uploading}
              />
            </label>
            {imageUrl && (
              <span className="text-xs text-emerald-700 font-medium">Image attached</span>
            )}
          </div>

          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" {...form.register("isAvailable")} className="rounded" />
            Available for booking
          </label>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={saving || uploading}>
              {saving ? "Saving..." : editingItem ? "Save Changes" : "Add Prasadam"}
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
