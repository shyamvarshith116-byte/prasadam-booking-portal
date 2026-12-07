"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { CalendarClock, Edit, Lock, Plus, Trash2, Unlock } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { timeSlotSchema } from "@/lib/validations";
import { formatDate, formatTimeRange } from "@/lib/utils";
import type { z } from "zod";
import type { TimeSlot } from "@/types/database";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

type SlotForm = z.input<typeof timeSlotSchema>;

export function SlotsManager({
  templeId,
  initialGracePeriod,
  initialSlots,
}: {
  templeId: string;
  initialGracePeriod: number;
  initialSlots: TimeSlot[];
}) {
  const router = useRouter();
  const [slots, setSlots] = useState<TimeSlot[]>(initialSlots);
  const [gracePeriod, setGracePeriod] = useState(initialGracePeriod);
  const [savingGrace, setSavingGrace] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [editingSlot, setEditingSlot] = useState<TimeSlot | null>(null);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const today = new Date().toISOString().split("T")[0];

  const form = useForm<SlotForm>({
    resolver: zodResolver(timeSlotSchema),
    defaultValues: {
      slotDate: today,
      startTime: "09:00",
      endTime: "10:00",
      maxCapacity: 50,
    },
  });

  async function saveGracePeriod() {
    setSavingGrace(true);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("temples")
        .update({ grace_period_minutes: gracePeriod })
        .eq("id", templeId);

      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success("Collection grace period updated");
    } finally {
      setSavingGrace(false);
    }
  }

  async function onCreateSlot(values: SlotForm) {
    setSaving(true);
    try {
      const parsed = timeSlotSchema.parse(values);
      if (parsed.endTime <= parsed.startTime) {
        toast.error("End time must be after start time");
        return;
      }

      const supabase = createClient();
      const { data, error } = await supabase
        .from("time_slots")
        .insert({
          temple_id: templeId,
          slot_date: parsed.slotDate,
          start_time: parsed.startTime,
          end_time: parsed.endTime,
          max_capacity: parsed.maxCapacity,
        })
        .select()
        .single();

      if (error) {
        toast.error(error.message);
        return;
      }

      setSlots((prev) => [data as TimeSlot, ...prev]);
      setCreateOpen(false);
      toast.success("Collection slot created");
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function handleUpdateCapacity(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!editingSlot) return;
    setSaving(true);
    try {
      const fd = new FormData(e.currentTarget);
      const newCap = Number(fd.get("max_capacity"));
      if (newCap < editingSlot.booked_count) {
        toast.error(
          `Cannot set capacity below existing bookings (${editingSlot.booked_count})`
        );
        return;
      }
      const supabase = createClient();
      const { data, error } = await supabase
        .from("time_slots")
        .update({ max_capacity: newCap })
        .eq("id", editingSlot.id)
        .select()
        .single();

      if (error) {
        toast.error(error.message);
        return;
      }
      setSlots((prev) => prev.map((s) => (s.id === editingSlot.id ? (data as TimeSlot) : s)));
      setEditingSlot(null);
      toast.success("Slot capacity updated");
    } finally {
      setSaving(false);
    }
  }

  async function toggleClosed(slot: TimeSlot) {
    setBusyId(slot.id);
    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("time_slots")
        .update({ is_closed: !slot.is_closed })
        .eq("id", slot.id)
        .select()
        .single();
      if (error) {
        toast.error(error.message);
        return;
      }
      setSlots((prev) => prev.map((s) => (s.id === slot.id ? (data as TimeSlot) : s)));
      toast.success(data.is_closed ? "Slot closed" : "Slot reopened");
    } finally {
      setBusyId(null);
    }
  }

  async function deleteSlot(slot: TimeSlot) {
    if (slot.booked_count > 0) {
      toast.error("Cannot delete a slot with existing bookings. Close it instead.");
      return;
    }
    setBusyId(slot.id);
    try {
      const supabase = createClient();
      const { error } = await supabase.from("time_slots").delete().eq("id", slot.id);
      if (error) {
        toast.error(error.message);
        return;
      }
      setSlots((prev) => prev.filter((s) => s.id !== slot.id));
      toast.success("Empty slot deleted");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-serif text-3xl font-bold text-foreground">Time Slot Management</h1>
          <p className="text-sm text-muted-foreground">
            Control counter capacity, slot windows, and missed-slot grace period.
          </p>
        </div>
        <Button onClick={() => setCreateOpen(true)}>
          <Plus className="h-4 w-4" />
          Create Slot
        </Button>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Grace Period Configuration</CardTitle>
          <CardDescription>
            Minutes after a slot ends before uncollected bookings are marked missed and auto-rescheduled.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center gap-3">
          <Input
            type="number"
            min={0}
            max={180}
            value={gracePeriod}
            onChange={(e) => setGracePeriod(Number(e.target.value))}
            className="w-32"
          />
          <span className="text-sm text-muted-foreground">minutes</span>
          <Button size="sm" onClick={saveGracePeriod} isLoading={savingGrace}>
            Save Grace Period
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Time Window</TableHead>
                <TableHead>Occupancy</TableHead>
                <TableHead>Available</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {slots.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="py-10 text-center text-muted-foreground">
                    No time slots configured yet.
                  </TableCell>
                </TableRow>
              ) : (
                slots.map((slot) => {
                  const available = Math.max(0, slot.max_capacity - slot.booked_count);
                  const isFull = available === 0;
                  return (
                    <TableRow key={slot.id}>
                      <TableCell className="font-medium">{formatDate(slot.slot_date)}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1.5 text-sm">
                          <CalendarClock className="h-3.5 w-3.5 text-primary" />
                          {formatTimeRange(slot.start_time, slot.end_time)}
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className="font-medium">
                          {slot.booked_count} / {slot.max_capacity}
                        </span>
                      </TableCell>
                      <TableCell>{available}</TableCell>
                      <TableCell>
                        {slot.is_closed ? (
                          <Badge variant="secondary">Closed</Badge>
                        ) : isFull ? (
                          <Badge variant="destructive">Fully Booked</Badge>
                        ) : (
                          <Badge variant="success">Open</Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button variant="outline" size="sm" onClick={() => setEditingSlot(slot)}>
                            <Edit className="h-3.5 w-3.5" />
                            Capacity
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            isLoading={busyId === slot.id}
                            onClick={() => toggleClosed(slot)}
                          >
                            {slot.is_closed ? (
                              <>
                                <Unlock className="h-3.5 w-3.5" />
                                Reopen
                              </>
                            ) : (
                              <>
                                <Lock className="h-3.5 w-3.5" />
                                Close
                              </>
                            )}
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            disabled={busyId === slot.id || slot.booked_count > 0}
                            onClick={() => deleteSlot(slot)}
                            aria-label="Delete slot"
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogHeader>
          <DialogTitle>Create Collection Slot</DialogTitle>
          <DialogDescription>Add a new time slot with maximum devotee capacity.</DialogDescription>
        </DialogHeader>
        <form onSubmit={form.handleSubmit(onCreateSlot)} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Slot Date</Label>
            <Input type="date" min={today} {...form.register("slotDate")} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Start Time</Label>
              <Input type="time" {...form.register("startTime")} />
            </div>
            <div className="space-y-1.5">
              <Label>End Time</Label>
              <Input type="time" {...form.register("endTime")} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Maximum Capacity</Label>
            <Input type="number" min={1} {...form.register("maxCapacity")} />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={saving}>
              Create Slot
            </Button>
          </div>
        </form>
      </Dialog>

      <Dialog open={!!editingSlot} onOpenChange={(o) => !o && setEditingSlot(null)}>
        <DialogHeader>
          <DialogTitle>Edit Slot Capacity</DialogTitle>
          <DialogDescription>
            Cannot reduce below current booked count ({editingSlot?.booked_count ?? 0}).
          </DialogDescription>
        </DialogHeader>
        {editingSlot && (
          <form onSubmit={handleUpdateCapacity} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Maximum Capacity</Label>
              <Input
                name="max_capacity"
                type="number"
                min={editingSlot.booked_count || 1}
                defaultValue={editingSlot.max_capacity}
                required
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setEditingSlot(null)}>
                Cancel
              </Button>
              <Button type="submit" isLoading={saving}>
                Update Capacity
              </Button>
            </div>
          </form>
        )}
      </Dialog>
    </div>
  );
}
