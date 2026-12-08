import { ObjectId } from "mongodb";
import { z } from "zod";

export const STUDIO_CATEGORIES = [
  "Photo Studio",
  "Sound Stage",
  "Podcast Room",
  "Music Suite",
  "Art Workshop",
] as const;

export type StudioCategory = (typeof STUDIO_CATEGORIES)[number];

export const BOOKING_STATUSES = [
  "Pending",
  "Confirmed",
  "Completed",
  "Cancelled",
] as const;

export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export interface StudioDocument {
  _id?: ObjectId;
  title: string;
  category: StudioCategory;
  hourlyRate: number;
  securityDeposit: number;
  maxCapacity: number;
  location: string;
  imageUrl: string;
  gallery: string[];
  amenities: string[];
  overview: string;
  rating: number;
  reviewCount: number;
  ownerName: string;
  ownerEmail: string;
  ownerImage: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface BookingDocument {
  _id?: ObjectId;
  studioId: string;
  studioTitle: string;
  studioImage: string;
  studioCategory: string;
  studioLocation: string;
  hostEmail: string;
  hostName: string;
  userEmail: string;
  userName: string;
  date: string;
  startTime: string;
  endTime: string;
  startHour: number;
  endHour: number;
  totalHours: number;
  hourlyRate: number;
  securityDeposit: number;
  totalAmount: number;
  notes: string;
  status: BookingStatus;
  invoiceNumber: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface ReviewDocument {
  _id?: ObjectId;
  studioId: string;
  userEmail: string;
  userName: string;
  userImage: string | null;
  rating: number;
  comment: string;
  createdAt: Date;
}

export interface WishlistDocument {
  _id?: ObjectId;
  userEmail: string;
  studioId: string;
  createdAt: Date;
}

const imageUrlSchema = z.string().trim().url("Must be a valid image URL.");

export const createStudioSchema = z.object({
  title: z.string().trim().min(3, "Title must be at least 3 characters.").max(120),
  category: z.enum(STUDIO_CATEGORIES),
  hourlyRate: z.coerce
    .number()
    .finite()
    .min(10, "Hourly rate must be at least $10.")
    .max(5000),
  securityDeposit: z.coerce.number().finite().min(0).max(10000).default(0),
  maxCapacity: z.coerce.number().int().min(1).max(200),
  location: z.string().trim().min(3, "Location is required.").max(120),
  imageUrl: imageUrlSchema,
  gallery: z.array(imageUrlSchema).max(12).optional().default([]),
  amenities: z
    .array(z.string().trim().min(1).max(80))
    .min(1, "Include at least one studio amenity.")
    .max(25),
  overview: z
    .string()
    .trim()
    .min(20, "Overview must be at least 20 characters.")
    .max(3000),
});

export const updateStudioSchema = createStudioSchema.partial().refine(
  (data) => Object.keys(data).length > 0,
  { message: "Provide at least one field to update." }
);

const timeOrHourInput = z.union([z.string().trim().min(1), z.number().finite()]);

export const createBookingSchema = z.object({
  studioId: z.string().trim().min(1, "studioId is required."),
  date: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must use YYYY-MM-DD format."),
  startTime: timeOrHourInput.optional(),
  endTime: timeOrHourInput.optional(),
  startHour: timeOrHourInput.optional(),
  endHour: timeOrHourInput.optional(),
  notes: z.string().trim().max(1000).optional().default(""),
});

export const updateBookingStatusSchema = z.object({
  status: z.enum(["Confirmed", "Completed", "Cancelled"]),
});

export const createReviewSchema = z.object({
  studioId: z.string().trim().min(1, "studioId is required."),
  rating: z.coerce.number().int().min(1).max(5),
  comment: z
    .string()
    .trim()
    .min(3, "Review comment must be at least 3 characters.")
    .max(1200),
});

export const toggleWishlistSchema = z.object({
  studioId: z.string().trim().min(1, "studioId is required."),
});

/**
 * Safely parses a 24-hex-character MongoDB ObjectId string. Returns null if invalid.
 */
export function parseObjectId(id: string): ObjectId | null {
  if (!ObjectId.isValid(id)) {
    return null;
  }
  const objectId = new ObjectId(id);
  return objectId.toHexString() === id.toLowerCase() ? objectId : null;
}

/**
 * Escapes special regular-expression characters in user search strings.
 */
export function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Validates that a `YYYY-MM-DD` string represents a real calendar date.
 */
export function isValidCalendarDate(dateStr: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
  if (!match) {
    return false;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() + 1 === month &&
    parsed.getUTCDate() === day
  );
}

/**
 * Converts a 24h time string (e.g. `"10:00"`, `"14:30"`) or numeric hour (e.g. `10`)
 * into a numeric hour value in `[0, 24]`. Returns `null` if invalid.
 */
export function parseBookingHour(input: string | number | undefined): number | null {
  if (input === undefined) {
    return null;
  }

  if (typeof input === "number") {
    if (!Number.isFinite(input) || input < 0 || input > 24) {
      return null;
    }
    return Math.round(input * 100) / 100;
  }

  const trimmed = input.trim();
  const numericOnly = /^\d{1,2}(\.\d+)?$/.exec(trimmed);
  if (numericOnly) {
    const num = Number(trimmed);
    return Number.isFinite(num) && num >= 0 && num <= 24 ? num : null;
  }

  const timeMatch = /^(\d{1,2}):(\d{2})$/.exec(trimmed);
  if (!timeMatch) {
    return null;
  }

  const hours = Number(timeMatch[1]);
  const minutes = Number(timeMatch[2]);
  if (hours < 0 || hours > 24 || minutes < 0 || minutes >= 60) {
    return null;
  }
  if (hours === 24 && minutes !== 0) {
    return null;
  }

  return Math.round((hours + minutes / 60) * 100) / 100;
}

/**
 * Formats a numeric hour (e.g. `10` or `14.5`) into a 24-hour `"HH:MM"` string.
 */
export function formatHourString(hourValue: number): string {
  const wholeHours = Math.floor(hourValue);
  const minutes = Math.round((hourValue - wholeHours) * 60);
  const hh = String(wholeHours).padStart(2, "0");
  const mm = String(minutes).padStart(2, "0");
  return `${hh}:${mm}`;
}

/**
 * Formats Zod validation issues into a concise human-readable message.
 */
export function formatZodError(error: z.ZodError): string {
  return error.errors
    .map((issue) =>
      issue.path.length > 0 ? `${issue.path.join(".")}: ${issue.message}` : issue.message
    )
    .join("; ");
}
