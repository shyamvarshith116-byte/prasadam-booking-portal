import { z } from "zod";

export const registerSchema = z.object({
  fullName: z.string().min(2, "Full name must be at least 2 characters").max(100),
  email: z.string().email("Enter a valid email address"),
  phone: z
    .string()
    .regex(/^[0-9+\-\s]{10,15}$/, "Enter a valid phone number (10-15 digits)"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

export const otpVerifySchema = z.object({
  email: z.string().email(),
  token: z.string().length(6, "OTP must be 6 digits").regex(/^\d{6}$/, "OTP must be numeric"),
});

export const loginSchema = z.object({
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

export const forgotPasswordSchema = z.object({
  email: z.string().email("Enter a valid email address"),
});

export const resetPasswordSchema = z
  .object({
    password: z.string().min(8, "Password must be at least 8 characters"),
    confirmPassword: z.string().min(8),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const createTempleSchema = z.object({
  name: z.string().min(3, "Temple name is required"),
  location: z.string().min(2, "Location is required"),
  address: z.string().min(5, "Full address is required"),
  description: z.string().min(10, "Description must be at least 10 characters"),
  contactPhone: z.string().optional(),
  contactEmail: z.string().email("Invalid contact email").optional().or(z.literal("")),
  gracePeriodMinutes: z.coerce.number().int().min(0).max(180).default(15),
  paymentQrUpiId: z.string().optional(),
  adminName: z.string().min(2, "Temple admin name is required"),
  adminEmail: z.string().email("Temple admin email is required"),
  adminPhone: z.string().optional(),
  adminPassword: z.string().min(8, "Admin initial password must be at least 8 characters"),
});

export const prasadamSchema = z.object({
  name: z.string().min(2, "Prasadam name is required"),
  description: z.string().min(4, "Description is required"),
  price: z.coerce.number().min(0, "Price cannot be negative"),
  maxOrderQuantity: z.coerce.number().int().min(1).max(100),
  stockQuantity: z.coerce.number().int().min(0),
  isAvailable: z.boolean().default(true),
  imageUrl: z.string().optional(),
});

export const timeSlotSchema = z.object({
  slotDate: z.string().min(1, "Date is required"),
  startTime: z.string().min(1, "Start time is required"),
  endTime: z.string().min(1, "End time is required"),
  maxCapacity: z.coerce.number().int().min(1, "Capacity must be at least 1").max(5000),
});

export const createBookingSchema = z.object({
  templeId: z.string().uuid(),
  timeSlotId: z.string().uuid(),
  paymentMethod: z.enum(["COD", "ONLINE_QR"]),
  notes: z.string().max(300).optional(),
  items: z
    .array(
      z.object({
        prasadamId: z.string().uuid(),
        quantity: z.number().int().min(1),
      })
    )
    .min(1, "Select at least one prasadam item"),
  clearCart: z.boolean().default(true),
});
