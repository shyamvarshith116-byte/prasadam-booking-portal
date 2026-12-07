export type UserRole = "main_admin" | "temple_admin" | "customer";

export type PaymentMethod = "COD" | "ONLINE_QR";
export type PaymentStatus = "PENDING" | "PAID" | "FAILED" | "REFUNDED";
export type BookingStatus =
  | "CONFIRMED"
  | "COMPLETED"
  | "MISSED"
  | "RESCHEDULED"
  | "CANCELLED";

export interface Profile {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  role: UserRole;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Temple {
  id: string;
  name: string;
  location: string;
  address: string;
  description: string;
  contact_phone: string | null;
  contact_email: string | null;
  image_urls: string[];
  grace_period_minutes: number;
  payment_qr_upi_id: string | null;
  payment_qr_image_url: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface TempleAdmin {
  id: string;
  profile_id: string;
  temple_id: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  profile?: Profile;
  temple?: Temple;
}

export interface PrasadamItem {
  id: string;
  temple_id: string;
  name: string;
  description: string;
  price: number;
  image_url: string | null;
  is_available: boolean;
  max_order_quantity: number;
  stock_quantity: number;
  created_at: string;
  updated_at: string;
}

export interface TimeSlot {
  id: string;
  temple_id: string;
  slot_date: string;
  start_time: string;
  end_time: string;
  max_capacity: number;
  booked_count: number;
  is_closed: boolean;
  created_at: string;
  updated_at: string;
}

export interface BookingItem {
  id: string;
  booking_id: string;
  prasadam_id: string;
  prasadam_name: string;
  unit_price: number;
  quantity: number;
  subtotal: number;
  created_at: string;
}

export interface ReschedulingHistory {
  id: string;
  booking_id: string;
  previous_slot_id: string;
  new_slot_id: string;
  previous_date: string;
  previous_start_time: string;
  previous_end_time: string;
  new_date: string;
  new_start_time: string;
  new_end_time: string;
  reason: string;
  rescheduled_by: string;
  created_at: string;
}

export interface Booking {
  id: string;
  booking_reference: string;
  customer_id: string;
  temple_id: string;
  time_slot_id: string;
  original_time_slot_id: string;
  collection_date: string;
  collection_start_time: string;
  collection_end_time: string;
  total_amount: number;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  booking_status: BookingStatus;
  reschedule_count: number;
  verified_by: string | null;
  collected_at: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  temple?: Temple;
  customer?: Profile;
  booking_items?: BookingItem[];
  booking_rescheduling_history?: ReschedulingHistory[];
  booking_verification_tokens?: { raw_token: string; is_used: boolean; used_at: string | null }[];
}
