"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Building2, Edit, Plus, Search, Trash2, Upload } from "lucide-react";
import { createTempleSchema } from "@/lib/validations";
import type { z } from "zod";
import type { Temple } from "@/types/database";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

type CreateTempleForm = z.input<typeof createTempleSchema>;

export function TemplesManager({ initialTemples }: { initialTemples: Temple[] }) {
  const router = useRouter();
  const [temples, setTemples] = useState<Temple[]>(initialTemples);
  const [search, setSearch] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [editTemple, setEditTemple] = useState<Temple | null>(null);
  const [uploadedUrls, setUploadedUrls] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const form = useForm<CreateTempleForm>({
    resolver: zodResolver(createTempleSchema),
    defaultValues: {
      gracePeriodMinutes: 15,
    },
  });

  const filtered = temples.filter(
    (t) =>
      t.name.toLowerCase().includes(search.toLowerCase()) ||
      t.location.toLowerCase().includes(search.toLowerCase())
  );

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", "temples");
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Upload failed");
        return;
      }
      setUploadedUrls((prev) => [...prev, data.url]);
      toast.success("Image uploaded");
    } finally {
      setUploading(false);
    }
  }

  async function onCreateSubmit(values: CreateTempleForm) {
    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/temples", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, imageUrls: uploadedUrls }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to create temple");
        return;
      }
      setTemples((prev) => [data.temple, ...prev]);
      toast.success("Temple and Temple Admin created successfully");
      setCreateOpen(false);
      form.reset();
      setUploadedUrls([]);
      router.refresh();
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggleActive(temple: Temple) {
    setBusyId(temple.id);
    try {
      const res = await fetch(`/api/admin/temples/${temple.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_active: !temple.is_active }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Update failed");
        return;
      }
      setTemples((prev) => prev.map((t) => (t.id === temple.id ? data.temple : t)));
      toast.success(data.temple.is_active ? "Temple activated" : "Temple deactivated");
    } finally {
      setBusyId(null);
    }
  }

  async function handleEditSave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!editTemple) return;
    setSubmitting(true);
    try {
      const fd = new FormData(e.currentTarget);
      const res = await fetch(`/api/admin/temples/${editTemple.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: fd.get("name"),
          location: fd.get("location"),
          address: fd.get("address"),
          description: fd.get("description"),
          contact_phone: fd.get("contact_phone") || null,
          contact_email: fd.get("contact_email") || null,
          grace_period_minutes: Number(fd.get("grace_period_minutes") || 15),
          payment_qr_upi_id: fd.get("payment_qr_upi_id") || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Update failed");
        return;
      }
      setTemples((prev) => prev.map((t) => (t.id === editTemple.id ? data.temple : t)));
      setEditTemple(null);
      toast.success("Temple updated");
      router.refresh();
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(temple: Temple) {
    setBusyId(temple.id);
    try {
      const res = await fetch(`/api/admin/temples/${temple.id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to delete temple");
        return;
      }
      setTemples((prev) => prev.filter((t) => t.id !== temple.id));
      toast.success("Temple deleted");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-serif text-3xl font-bold text-foreground">Temples</h1>
          <p className="text-sm text-muted-foreground">
            Onboard temples, assign temple administrators, and manage temple status.
          </p>
        </div>
        <Button onClick={() => setCreateOpen(true)}>
          <Plus className="h-4 w-4" />
          Add Temple
        </Button>
      </div>

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search temples by name or location..."
          className="pl-9"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Temple</TableHead>
                <TableHead>Location</TableHead>
                <TableHead>Grace Period</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="py-10 text-center text-muted-foreground">
                    No temples found.
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((temple) => (
                  <TableRow key={temple.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-muted text-primary overflow-hidden">
                          {temple.image_urls?.[0] ? (
                            <img
                              src={temple.image_urls[0]}
                              alt={temple.name}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <Building2 className="h-5 w-5" />
                          )}
                        </div>
                        <div>
                          <p className="font-medium text-foreground">{temple.name}</p>
                          <p className="text-xs text-muted-foreground line-clamp-1">
                            {temple.address}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm">{temple.location}</TableCell>
                    <TableCell className="text-sm">{temple.grace_period_minutes} mins</TableCell>
                    <TableCell>
                      <Badge variant={temple.is_active ? "success" : "secondary"}>
                        {temple.is_active ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setEditTemple(temple)}
                        >
                          <Edit className="h-3.5 w-3.5" />
                          Edit
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          isLoading={busyId === temple.id}
                          onClick={() => handleToggleActive(temple)}
                        >
                          {temple.is_active ? "Deactivate" : "Activate"}
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          disabled={busyId === temple.id}
                          onClick={() => handleDelete(temple)}
                          aria-label="Delete temple"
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

      {/* Create Temple + Temple Admin Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogHeader>
          <DialogTitle>Add New Temple & Admin</DialogTitle>
          <DialogDescription>
            Create a temple profile and provision its dedicated Temple Admin account.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={form.handleSubmit(onCreateSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Temple Name</Label>
              <Input placeholder="Sri Venkateswara Temple" {...form.register("name")} />
              {form.formState.errors.name && (
                <p className="text-xs text-destructive">{form.formState.errors.name.message}</p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label>Location (City / State)</Label>
              <Input placeholder="Tirupati, AP" {...form.register("location")} />
              {form.formState.errors.location && (
                <p className="text-xs text-destructive">{form.formState.errors.location.message}</p>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Full Address</Label>
            <Input placeholder="123 Temple Road, Tirumala" {...form.register("address")} />
            {form.formState.errors.address && (
              <p className="text-xs text-destructive">{form.formState.errors.address.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label>Description</Label>
            <Textarea
              placeholder="Brief overview of the temple and prasadam counter..."
              {...form.register("description")}
            />
            {form.formState.errors.description && (
              <p className="text-xs text-destructive">
                {form.formState.errors.description.message}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label>Contact Phone</Label>
              <Input placeholder="+91 9876543210" {...form.register("contactPhone")} />
            </div>
            <div className="space-y-1.5">
              <Label>Grace Period (mins)</Label>
              <Input type="number" {...form.register("gracePeriodMinutes")} />
            </div>
            <div className="space-y-1.5">
              <Label>UPI ID (Optional QR)</Label>
              <Input placeholder="temple@upi" {...form.register("paymentQrUpiId")} />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Temple Image</Label>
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
              <span className="text-xs text-muted-foreground">
                {uploadedUrls.length} image(s) attached
              </span>
            </div>
          </div>

          <div className="border-t border-border pt-3 space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">
              Temple Administrator Account
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Admin Name</Label>
                <Input placeholder="Ramesh Rao" {...form.register("adminName")} />
                {form.formState.errors.adminName && (
                  <p className="text-xs text-destructive">
                    {form.formState.errors.adminName.message}
                  </p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label>Admin Email</Label>
                <Input type="email" placeholder="admin@temple.org" {...form.register("adminEmail")} />
                {form.formState.errors.adminEmail && (
                  <p className="text-xs text-destructive">
                    {form.formState.errors.adminEmail.message}
                  </p>
                )}
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Admin Phone</Label>
                <Input placeholder="+91 9876543210" {...form.register("adminPhone")} />
              </div>
              <div className="space-y-1.5">
                <Label>Initial Password</Label>
                <PasswordInput placeholder="Min 8 characters" {...form.register("adminPassword")} />
                {form.formState.errors.adminPassword && (
                  <p className="text-xs text-destructive">
                    {form.formState.errors.adminPassword.message}
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={submitting || uploading}>
              {submitting ? "Creating Temple..." : "Create Temple & Admin"}
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Edit Temple Dialog */}
      <Dialog open={!!editTemple} onOpenChange={(open) => !open && setEditTemple(null)}>
        <DialogHeader>
          <DialogTitle>Edit Temple</DialogTitle>
          <DialogDescription>Update temple details and counter configuration.</DialogDescription>
        </DialogHeader>
        {editTemple && (
          <form onSubmit={handleEditSave} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Temple Name</Label>
              <Input name="name" defaultValue={editTemple.name} required />
            </div>
            <div className="space-y-1.5">
              <Label>Location</Label>
              <Input name="location" defaultValue={editTemple.location} required />
            </div>
            <div className="space-y-1.5">
              <Label>Address</Label>
              <Input name="address" defaultValue={editTemple.address} required />
            </div>
            <div className="space-y-1.5">
              <Label>Description</Label>
              <Textarea name="description" defaultValue={editTemple.description} required />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Grace Period (mins)</Label>
                <Input
                  name="grace_period_minutes"
                  type="number"
                  defaultValue={editTemple.grace_period_minutes}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Payment UPI ID</Label>
                <Input
                  name="payment_qr_upi_id"
                  defaultValue={editTemple.payment_qr_upi_id || ""}
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setEditTemple(null)}>
                Cancel
              </Button>
              <Button type="submit" isLoading={submitting}>
                Save Changes
              </Button>
            </div>
          </form>
        )}
      </Dialog>
    </div>
  );
}
