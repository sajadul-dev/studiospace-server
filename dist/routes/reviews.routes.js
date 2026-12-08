import { Router } from "express";
import { getReviewsCollection, getStudiosCollection, } from "../config/db.js";
import { verifyAuthToken } from "../middleware/auth.middleware.js";
import { createReviewSchema, formatZodError, parseObjectId, } from "../models/studio.schema.js";
import { recalculateStudioRating } from "../utils/studio.utils.js";
const reviewsRouter = Router();
/**
 * POST /api/reviews
 * Adds a review for a studio and recalculates the studio's average rating and reviewCount.
 */
reviewsRouter.post("/", verifyAuthToken, async (req, res) => {
    const parsed = createReviewSchema.safeParse(req.body);
    if (!parsed.success) {
        res.status(400).json({
            success: false,
            message: formatZodError(parsed.error),
        });
        return;
    }
    const { studioId, rating, comment } = parsed.data;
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
        const reviewDoc = {
            studioId: normalizedStudioId,
            userEmail: req.user.email,
            userName: req.user.name,
            userImage: req.user.image ?? null,
            rating,
            comment,
            createdAt: new Date(),
        };
        const insertResult = await getReviewsCollection().insertOne(reviewDoc);
        const summary = await recalculateStudioRating(studioObjectId);
        res.status(201).json({
            success: true,
            message: "Review submitted.",
            review: {
                _id: insertResult.insertedId,
                ...reviewDoc,
            },
            studioRating: summary.rating,
            reviewCount: summary.reviewCount,
        });
    }
    catch (error) {
        console.error("[reviews/create] Error creating review:", error);
        res.status(500).json({
            success: false,
            message: "Failed to submit review.",
        });
    }
});
export default reviewsRouter;
//# sourceMappingURL=reviews.routes.js.map