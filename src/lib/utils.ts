import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatDate(dateStr: string): string {
  const date = new Date(dateStr + (dateStr.includes("T") ? "" : "T00:00:00"));
  return date.toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatTime(timeStr: string): string {
  const [hours, minutes] = timeStr.split(":").map(Number);
  const period = hours >= 12 ? "PM" : "AM";
  const displayHour = hours % 12 || 12;
  return `${displayHour}:${String(minutes).padStart(2, "0")} ${period}`;
}

export function formatTimeRange(start: string, end: string): string {
  return `${formatTime(start)} - ${formatTime(end)}`;
}

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

/**
 * Returns today's date string (YYYY-MM-DD) in Asia/Kolkata (IST, UTC+05:30).
 */
export function getIstTodayDateString(nowMs = Date.now()): string {
  return new Date(nowMs + IST_OFFSET_MS).toISOString().split("T")[0];
}

/**
 * Returns true when a slot's end time (in IST, matching the DB booking RPC)
 * has already passed relative to `nowMs`.
 */
export function isSlotCompleted(
  slot: { slot_date: string; end_time: string },
  nowMs = Date.now()
): boolean {
  const normalizedEndTime = slot.end_time.length === 5 ? `${slot.end_time}:00` : slot.end_time;
  const slotEndMs = Date.parse(`${slot.slot_date}T${normalizedEndTime}+05:30`);
  if (Number.isNaN(slotEndMs)) return false;
  return slotEndMs <= nowMs;
}

export function filterOpenUpcomingSlots<
  T extends { slot_date: string; end_time: string; booked_count: number; max_capacity: number }
>(slots: T[], nowMs = Date.now()): T[] {
  return slots.filter((s) => s.booked_count < s.max_capacity && !isSlotCompleted(s, nowMs));
}
