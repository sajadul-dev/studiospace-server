import { Router } from "express";
import { getStudiosCollection, getWishlistsCollection, } from "../config/db.js";
import { verifyAuthToken } from "../middleware/auth.middleware.js";
import { formatZodError, parseObjectId, toggleWishlistSchema, } from "../models/studio.schema.js";
const wishlistRouter = Router();
/**
 * GET /api/wishlist
 * Returns the authenticated user's saved studio IDs and populated studio documents.
 */
wishlistRouter.get("/", verifyAuthToken, async (req, res) => {
    try {
        const entries = await getWishlistsCollection()
            .find({ userEmail: req.user.email })
            .sort({ createdAt: -1 })
            .toArray();
        const studioIds = entries.map((entry) => entry.studioId);
        const objectIds = studioIds
            .map((id) => parseObjectId(id))
            .filter((id) => id !== null);
        const studios = objectIds.length > 0
            ? await getStudiosCollection()
                .find({ _id: { $in: objectIds } })
                .toArray()
            : [];
        const studioMap = new Map(studios.map((studio) => [studio._id?.toHexString(), studio]));
        const orderedStudios = studioIds
            .map((id) => studioMap.get(id))
            .filter((studio) => studio !== undefined);
        res.status(200).json({
            success: true,
            studioIds,
            studios: orderedStudios,
        });
    }
    catch (error) {
        console.error("[wishlist/list] Error fetching wishlist:", error);
        res.status(500).json({
            success: false,
            message: "Failed to load saved studios.",
        });
    }
});
/**
 * POST /api/wishlist/toggle
 * Adds or removes `{ userEmail, studioId }` in MongoDB and returns `{ saved: boolean }`.
 */
wishlistRouter.post("/toggle", verifyAuthToken, async (req, res) => {
    const parsed = toggleWishlistSchema.safeParse(req.body);
    if (!parsed.success) {
        res.status(400).json({
            success: false,
            message: formatZodError(parsed.error),
        });
        return;
    }
    const studioObjectId = parseObjectId(parsed.data.studioId);
    if (!studioObjectId) {
        res.status(400).json({
            success: false,
            message: "Invalid studio ID.",
        });
        return;
    }
    const studioId = studioObjectId.toHexString();
    const userEmail = req.user.email;
    try {
        const studioExists = await getStudiosCollection().findOne({ _id: studioObjectId }, { projection: { _id: 1 } });
        if (!studioExists) {
            res.status(404).json({
                success: false,
                message: "Studio not found.",
            });
            return;
        }
        const wishlistsCollection = getWishlistsCollection();
        const existing = await wishlistsCollection.findOne({
            userEmail,
            studioId,
        });
        if (existing) {
            await wishlistsCollection.deleteOne({ _id: existing._id });
            res.status(200).json({
                success: true,
                saved: false,
            });
            return;
        }
        await wishlistsCollection.insertOne({
            userEmail,
            studioId,
            createdAt: new Date(),
        });
        res.status(200).json({
            success: true,
            saved: true,
        });
    }
    catch (error) {
        console.error("[wishlist/toggle] Error toggling wishlist:", error);
        res.status(500).json({
            success: false,
            message: "Failed to update saved studios.",
        });
    }
});
export default wishlistRouter;
//# sourceMappingURL=wishlist.routes.js.map