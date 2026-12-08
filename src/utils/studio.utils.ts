import type { ObjectId } from "mongodb";
import { getReviewsCollection, getStudiosCollection } from "../config/db.js";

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
