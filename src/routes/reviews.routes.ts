import { Router, type Request, type Response } from "express";
import type { ObjectId } from "mongodb";
import {
  getReviewsCollection,
  getStudiosCollection,
} from "../config/db.js";
import { verifyAuthToken } from "../middleware/auth.middleware.js";
import {
  createReviewSchema,
  formatZodError,
  parseObjectId,
  type ReviewDocument,
} from "../models/studio.schema.js";

const reviewsRouter = Router();

/**
 * Recalculates average rating and review count for a studio from the `reviews` collection.
 */
export async function recalculateStudioRating(
  studioObjectId: ObjectId
): Promise<{ rating: number; reviewCount: number }> {
  const studioId = studioObjectId.toHexString();
  const stats = await getReviewsCollection()
    .aggregate<{ _id: null; avgRating: number; count: number }>([
      { $match: { studioId } },
      {
        $group: {
          _id: null,
          avgRating: { $avg: "$rating" },
          count: { $sum: 1 },
        },
      },
    ])
    .toArray();

  const reviewCount = stats[0]?.count ?? 0;
  const rating =
    reviewCount > 0 ? Math.round(stats[0].avgRating * 10) / 10 : 4.8;

  await getStudiosCollection().updateOne(
    { _id: studioObjectId },
    {
      $set: {
        rating,
        reviewCount,
        updatedAt: new Date(),
      },
    }
  );

  return { rating, reviewCount };
}

/**
 * POST /api/reviews
 * Adds a review for a studio and recalculates the studio's average rating and reviewCount.
 */
reviewsRouter.post(
  "/",
  verifyAuthToken,
  async (req: Request, res: Response): Promise<void> => {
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
      const reviewDoc: ReviewDocument = {
        studioId: normalizedStudioId,
        userEmail: req.user!.email,
        userName: req.user!.name,
        userImage: req.user!.image ?? null,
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
    } catch (error) {
      console.error("[reviews/create] Error creating review:", error);
      res.status(500).json({
        success: false,
        message: "Failed to submit review.",
      });
    }
  }
);

export default reviewsRouter;
