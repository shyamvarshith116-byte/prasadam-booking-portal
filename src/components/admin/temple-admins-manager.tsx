"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { KeyRound, Plus, Shield } from "lucide-react";
import type { Temple, TempleAdmin } from "@/types/database";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export function TempleAdminsManager({
  initialAdmins,
  temples,
}: {
  initialAdmins: TempleAdmin[];
  temples: Temple[];
}) {
  const router = useRouter();
  const [admins, setAdmins] = useState<TempleAdmin[]>(initialAdmins);
  const [addOpen, setAddOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function handleCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const fd = new FormData(e.currentTarget);
      const res = await fetch("/api/admin/temple-admins", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create",
          fullName: fd.get("fullName"),
          email: fd.get("email"),
          phone: fd.get("phone"),
          password: fd.get("password"),
          templeId: fd.get("templeId"),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to add temple admin");
        return;
      }
      toast.success("Temple admin added");
      setAddOpen(false);
      router.refresh();
    } finally {
      setSubmitting(false);
    }
  }

  async function handleReassign(adminId: string, templeId: string) {
    setBusyId(adminId);
    try {
      const res = await fetch("/api/admin/temple-admins", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reassign", templeAdminId: adminId, templeId }),
      });
      if (!res.ok) {
        toast.error("Failed to reassign temple");
        return;
      }
      toast.success("Temple reassigned");
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function handleToggle(admin: TempleAdmin) {
    setBusyId(admin.id);
    try {
      const next = !admin.is_active;
      const res = await fetch("/api/admin/temple-admins", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "toggle_active",
          templeAdminId: admin.id,
          profileId: admin.profile_id,
          isActive: next,
        }),
      });
      if (!res.ok) {
        toast.error("Failed to update status");
        return;
      }
      setAdmins((prev) =>
        prev.map((a) => (a.id === admin.id ? { ...a, is_active: next } : a))
      );
      toast.success(next ? "Temple admin activated" : "Temple admin deactivated");
    } finally {
      setBusyId(null);
    }
  }

  async function handleResetPassword(email?: string) {
    if (!email) return;
    const res = await fetch("/api/admin/temple-admins", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "reset_password", email }),
    });
    if (!res.ok) {
      toast.error("Failed to send reset link");
      return;
    }
    toast.success(`Password reset link sent to ${email}`);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-serif text-3xl font-bold text-foreground">Temple Admins</h1>
          <p className="text-sm text-muted-foreground">
            Manage temple administrators, temple assignments, and account access.
          </p>
        </div>
        <Button onClick={() => setAddOpen(true)}>
          <Plus className="h-4 w-4" />
          Add Temple Admin
        </Button>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Administrator</TableHead>
                <TableHead>Assigned Temple</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {admins.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="py-10 text-center text-muted-foreground">
                    No temple administrators found.
                  </TableCell>
                </TableRow>
              ) : (
                admins.map((admin) => (
                  <TableRow key={admin.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                          <Shield className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium text-foreground">
                            {admin.profile?.full_name || "Admin"}
                          </p>
                          <p className="text-xs text-muted-foreground">{admin.profile?.email}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Select
                        value={admin.temple_id}
                        disabled={busyId === admin.id}
                        onChange={(e) => handleReassign(admin.id, e.target.value)}
                        className="max-w-xs h-9"
                      >
                        {temples.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.name}
                          </option>
                        ))}
                      </Select>
                    </TableCell>
                    <TableCell>
                      <Badge variant={admin.is_active ? "success" : "secondary"}>
                        {admin.is_active ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleResetPassword(admin.profile?.email)}
                        >
                          <KeyRound className="h-3.5 w-3.5" />
                          Reset Access
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          isLoading={busyId === admin.id}
                          onClick={() => handleToggle(admin)}
                        >
                          {admin.is_active ? "Deactivate" : "Activate"}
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

      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogHeader>
          <DialogTitle>Add Temple Administrator</DialogTitle>
          <DialogDescription>Assign a new administrator to an existing temple.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Full Name</Label>
            <Input name="fullName" required />
          </div>
          <div className="space-y-1.5">
            <Label>Email</Label>
            <Input name="email" type="email" required />
          </div>
          <div className="space-y-1.5">
            <Label>Phone</Label>
            <Input name="phone" />
          </div>
          <div className="space-y-1.5">
            <Label>Initial Password</Label>
            <PasswordInput name="password" minLength={8} required />
          </div>
          <div className="space-y-1.5">
            <Label>Assign Temple</Label>
            <Select name="templeId" required>
              {temples.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({t.location})
                </option>
              ))}
            </Select>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setAddOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={submitting}>
              Create Admin
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
