import crypto from "node:crypto";
import { Router } from "express";
import { getBookingsCollection, getStudiosCollection, } from "../config/db.js";
import { verifyAuthToken } from "../middleware/auth.middleware.js";
import { createBookingSchema, formatHourString, formatZodError, isValidCalendarDate, parseBookingHour, parseObjectId, updateBookingStatusSchema, } from "../models/studio.schema.js";
const bookingsRouter = Router();
const CONFLICT_MESSAGE = "This studio is already confirmed for the selected time slot. Please choose different hours.";
function getParamId(req) {
    const raw = req.params.id;
    return Array.isArray(raw) ? raw[0] ?? "" : raw ?? "";
}
function generateInvoiceNumber() {
    const year = new Date().getFullYear();
    const suffix = crypto.randomInt(1000, 9999);
    return `SS-${year}-${suffix}`;
}
/**
 * Checks whether any Confirmed booking overlaps `[startHour, endHour)` on `date` for `studioId`.
 */
export async function findOverlappingConfirmedBooking(studioId, date, startHour, endHour, excludeBookingId) {
    const query = {
        studioId,
        date,
        status: "Confirmed",
        startHour: { $lt: endHour },
        endHour: { $gt: startHour },
    };
    if (excludeBookingId) {
        query._id = { $ne: excludeBookingId };
    }
    return getBookingsCollection().findOne(query);
}
/**
 * POST /api/bookings
 * Creates a Pending studio booking after checking for Confirmed overlapping time slots.
 */
bookingsRouter.post("/", verifyAuthToken, async (req, res) => {
    const parsed = createBookingSchema.safeParse(req.body);
    if (!parsed.success) {
        res.status(400).json({
            success: false,
            message: formatZodError(parsed.error),
        });
        return;
    }
    const { studioId, date, notes } = parsed.data;
    if (!isValidCalendarDate(date)) {
        res.status(400).json({
            success: false,
            message: "Please provide a valid calendar date in YYYY-MM-DD format.",
        });
        return;
    }
    const newStartHour = parseBookingHour(parsed.data.startHour ?? parsed.data.startTime);
    const newEndHour = parseBookingHour(parsed.data.endHour ?? parsed.data.endTime);
    if (newStartHour === null || newEndHour === null || newEndHour <= newStartHour) {
        res.status(400).json({
            success: false,
            message: "Invalid session hours. End time must be later than start time (00:00–24:00).",
        });
        return;
    }
    const studioObjectId = parseObjectId(studioId);
    if (!studioObjectId) {
        res.status(400).json({
            success: false,
            message: "Invalid studio ID.",
        });
        return;
    }
    try {
        const studio = await getStudiosCollection().findOne({
            _id: studioObjectId,
        });
        if (!studio) {
            res.status(404).json({
                success: false,
                message: "Studio not found.",
            });
            return;
        }
        const normalizedStudioId = studioObjectId.toHexString();
        const conflictingBooking = await findOverlappingConfirmedBooking(normalizedStudioId, date, newStartHour, newEndHour);
        if (conflictingBooking) {
            res.status(409).json({
                success: false,
                message: CONFLICT_MESSAGE,
            });
            return;
        }
        const totalHours = Math.round((newEndHour - newStartHour) * 100) / 100;
        const totalAmount = Math.round((totalHours * studio.hourlyRate + studio.securityDeposit) * 100) /
            100;
        const now = new Date();
        const bookingDoc = {
            studioId: normalizedStudioId,
            studioTitle: studio.title,
            studioImage: studio.imageUrl,
            studioCategory: studio.category,
            studioLocation: studio.location,
            hostEmail: studio.ownerEmail,
            hostName: studio.ownerName,
            userEmail: req.user.email,
            userName: req.user.name,
            date,
            startTime: formatHourString(newStartHour),
            endTime: formatHourString(newEndHour),
            startHour: newStartHour,
            endHour: newEndHour,
            totalHours,
            hourlyRate: studio.hourlyRate,
            securityDeposit: studio.securityDeposit,
            totalAmount,
            notes,
            status: "Pending",
            invoiceNumber: generateInvoiceNumber(),
            createdAt: now,
            updatedAt: now,
        };
        const result = await getBookingsCollection().insertOne(bookingDoc);
        res.status(201).json({
            success: true,
            message: "Booking request submitted and pending host confirmation.",
            booking: {
                _id: result.insertedId,
                ...bookingDoc,
            },
        });
    }
    catch (error) {
        console.error("[bookings/create] Error creating booking:", error);
        res.status(500).json({
            success: false,
            message: "Failed to create booking.",
        });
    }
});
/**
 * GET /api/bookings/my-bookings
 * Returns bookings placed by the authenticated renter.
 */
bookingsRouter.get("/my-bookings", verifyAuthToken, async (req, res) => {
    try {
        const bookings = await getBookingsCollection()
            .find({ userEmail: req.user.email })
            .sort({ createdAt: -1 })
            .toArray();
        res.status(200).json({
            success: true,
            bookings,
        });
    }
    catch (error) {
        console.error("[bookings/my-bookings] Error fetching bookings:", error);
        res.status(500).json({
            success: false,
            message: "Failed to load your bookings.",
        });
    }
});
/**
 * GET /api/bookings/host-requests
 * Returns incoming bookings for studios owned by the authenticated host.
 */
bookingsRouter.get("/host-requests", verifyAuthToken, async (req, res) => {
    try {
        const bookings = await getBookingsCollection()
            .find({ hostEmail: req.user.email })
            .sort({ createdAt: -1 })
            .toArray();
        res.status(200).json({
            success: true,
            bookings,
        });
    }
    catch (error) {
        console.error("[bookings/host-requests] Error fetching host requests:", error);
        res.status(500).json({
            success: false,
            message: "Failed to load incoming booking requests.",
        });
    }
});
/**
 * PATCH /api/bookings/:id/status
 * Updates booking status with strict role and overlap checks.
 */
bookingsRouter.patch("/:id/status", verifyAuthToken, async (req, res) => {
    const id = getParamId(req);
    const bookingObjectId = parseObjectId(id);
    if (!bookingObjectId) {
        res.status(400).json({
            success: false,
            message: "Invalid booking ID.",
        });
        return;
    }
    const parsed = updateBookingStatusSchema.safeParse(req.body);
    if (!parsed.success) {
        res.status(400).json({
            success: false,
            message: formatZodError(parsed.error),
        });
        return;
    }
    const targetStatus = parsed.data.status;
    try {
        const bookingsCollection = getBookingsCollection();
        const booking = await bookingsCollection.findOne({ _id: bookingObjectId });
        if (!booking) {
            res.status(404).json({
                success: false,
                message: "Booking not found.",
            });
            return;
        }
        const callerEmail = req.user.email;
        const isHost = booking.hostEmail === callerEmail;
        const isRenter = booking.userEmail === callerEmail;
        if (!isHost && !isRenter) {
            res.status(403).json({
                success: false,
                message: "Forbidden: You do not have permission to update this booking.",
            });
            return;
        }
        if (!isHost && isRenter) {
            if (targetStatus !== "Cancelled") {
                res.status(403).json({
                    success: false,
                    message: "Forbidden: Only the studio host can confirm or complete bookings.",
                });
                return;
            }
            if (booking.status !== "Pending") {
                res.status(400).json({
                    success: false,
                    message: "Only pending bookings can be cancelled by the renter.",
                });
                return;
            }
        }
        if (isHost) {
            const validHostTransitions = {
                Pending: ["Confirmed", "Cancelled"],
                Confirmed: ["Completed", "Cancelled"],
                Completed: [],
                Cancelled: [],
            };
            const allowed = validHostTransitions[booking.status] ?? [];
            if (!allowed.includes(targetStatus)) {
                res.status(400).json({
                    success: false,
                    message: `Cannot transition booking from "${booking.status}" to "${targetStatus}".`,
                });
                return;
            }
            if (targetStatus === "Confirmed") {
                const conflict = await findOverlappingConfirmedBooking(booking.studioId, booking.date, booking.startHour, booking.endHour, booking._id);
                if (conflict) {
                    res.status(409).json({
                        success: false,
                        message: CONFLICT_MESSAGE,
                    });
                    return;
                }
            }
        }
        const updated = await bookingsCollection.findOneAndUpdate({ _id: bookingObjectId }, {
            $set: {
                status: targetStatus,
                updatedAt: new Date(),
            },
        }, { returnDocument: "after" });
        res.status(200).json({
            success: true,
            message: `Booking status updated to ${targetStatus}.`,
            booking: updated,
        });
    }
    catch (error) {
        console.error("[bookings/status] Error updating booking status:", error);
        res.status(500).json({
            success: false,
            message: "Failed to update booking status.",
        });
    }
});
export default bookingsRouter;
//# sourceMappingURL=bookings.routes.js.map