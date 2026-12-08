import { Router } from "express";
import { getReviewsCollection, getStudiosCollection, } from "../config/db.js";
import { verifyAuthToken } from "../middleware/auth.middleware.js";
import { createStudioSchema, escapeRegex, formatZodError, parseObjectId, STUDIO_CATEGORIES, updateStudioSchema, } from "../models/studio.schema.js";
const studiosRouter = Router();
function getParamId(req) {
    const raw = req.params.id;
    return Array.isArray(raw) ? raw[0] ?? "" : raw ?? "";
}
function resolveSortOption(sortParam) {
    switch (sortParam) {
        case "price_asc":
            return { hourlyRate: 1, createdAt: -1 };
        case "price_desc":
            return { hourlyRate: -1, createdAt: -1 };
        case "rating":
            return { rating: -1, reviewCount: -1, createdAt: -1 };
        case "newest":
        default:
            return { createdAt: -1 };
    }
}
/**
 * GET /api/studios/featured
 * Returns the top 6 highest-rated and newest studios strictly limited to 6 results.
 */
studiosRouter.get("/featured", async (_req, res) => {
    try {
        const studios = await getStudiosCollection()
            .find({})
            .sort({ rating: -1, createdAt: -1 })
            .limit(6)
            .toArray();
        res.status(200).json({
            success: true,
            studios,
        });
    }
    catch (error) {
        console.error("[studios/featured] Error fetching featured studios:", error);
        res.status(500).json({
            success: false,
            message: "Failed to load featured studios.",
        });
    }
});
/**
 * GET /api/studios/my-listings
 * Returns all studios created by the authenticated host.
 */
studiosRouter.get("/my-listings", verifyAuthToken, async (req, res) => {
    try {
        const ownerEmail = req.user.email;
        const studios = await getStudiosCollection()
            .find({ ownerEmail })
            .sort({ createdAt: -1 })
            .toArray();
        res.status(200).json({
            success: true,
            studios,
        });
    }
    catch (error) {
        console.error("[studios/my-listings] Error fetching host listings:", error);
        res.status(500).json({
            success: false,
            message: "Failed to load your studio listings.",
        });
    }
});
/**
 * GET /api/studios
 * Lists studios with optional category, search regex, and sort filters.
 */
studiosRouter.get("/", async (req, res) => {
    try {
        const filter = {};
        const category = typeof req.query.category === "string" ? req.query.category.trim() : "";
        const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
        if (category &&
            category.toLowerCase() !== "all" &&
            STUDIO_CATEGORIES.includes(category)) {
            filter.category = category;
        }
        if (search) {
            const safeRegex = new RegExp(escapeRegex(search), "i");
            filter.$or = [
                { title: safeRegex },
                { location: safeRegex },
                { overview: safeRegex },
            ];
        }
        const sort = resolveSortOption(req.query.sort);
        const studios = await getStudiosCollection().find(filter).sort(sort).toArray();
        res.status(200).json({
            success: true,
            count: studios.length,
            studios,
        });
    }
    catch (error) {
        console.error("[studios/list] Error listing studios:", error);
        res.status(500).json({
            success: false,
            message: "Failed to load studios.",
        });
    }
});
/**
 * GET /api/studios/:id
 * Returns a single studio document along with its reviews.
 */
studiosRouter.get("/:id", async (req, res) => {
    try {
        const id = getParamId(req);
        const objectId = parseObjectId(id);
        if (!objectId) {
            res.status(400).json({
                success: false,
                message: "Invalid studio ID.",
            });
            return;
        }
        const studio = await getStudiosCollection().findOne({ _id: objectId });
        if (!studio) {
            res.status(404).json({
                success: false,
                message: "Studio not found.",
            });
            return;
        }
        const reviews = await getReviewsCollection()
            .find({ studioId: objectId.toHexString() })
            .sort({ createdAt: -1 })
            .toArray();
        res.status(200).json({
            success: true,
            studio,
            reviews,
        });
    }
    catch (error) {
        console.error("[studios/detail] Error fetching studio:", error);
        res.status(500).json({
            success: false,
            message: "Failed to load studio details.",
        });
    }
});
/**
 * POST /api/studios
 * Creates a new studio listing owned by the authenticated user.
 */
studiosRouter.post("/", verifyAuthToken, async (req, res) => {
    const parsed = createStudioSchema.safeParse(req.body);
    if (!parsed.success) {
        res.status(400).json({
            success: false,
            message: formatZodError(parsed.error),
        });
        return;
    }
    try {
        const now = new Date();
        const newStudio = {
            ...parsed.data,
            gallery: parsed.data.gallery.length > 0
                ? parsed.data.gallery
                : [parsed.data.imageUrl],
            rating: 4.8,
            reviewCount: 0,
            ownerName: req.user.name,
            ownerEmail: req.user.email,
            ownerImage: req.user.image ?? null,
            createdAt: now,
            updatedAt: now,
        };
        const result = await getStudiosCollection().insertOne(newStudio);
        const createdStudio = {
            _id: result.insertedId,
            ...newStudio,
        };
        res.status(201).json({
            success: true,
            message: "Studio listing created.",
            studio: createdStudio,
        });
    }
    catch (error) {
        console.error("[studios/create] Error creating studio:", error);
        res.status(500).json({
            success: false,
            message: "Failed to create studio listing.",
        });
    }
});
async function handleStudioUpdate(req, res, partial) {
    const id = getParamId(req);
    const objectId = parseObjectId(id);
    if (!objectId) {
        res.status(400).json({
            success: false,
            message: "Invalid studio ID.",
        });
        return;
    }
    const schema = partial ? updateStudioSchema : createStudioSchema;
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
        res.status(400).json({
            success: false,
            message: formatZodError(parsed.error),
        });
        return;
    }
    try {
        const studiosCollection = getStudiosCollection();
        const existing = await studiosCollection.findOne({ _id: objectId });
        if (!existing) {
            res.status(404).json({
                success: false,
                message: "Studio not found.",
            });
            return;
        }
        if (existing.ownerEmail !== req.user.email) {
            res.status(403).json({
                success: false,
                message: "Forbidden: You can only edit your own studio listings.",
            });
            return;
        }
        const updated = await studiosCollection.findOneAndUpdate({ _id: objectId }, {
            $set: {
                ...parsed.data,
                updatedAt: new Date(),
            },
        }, { returnDocument: "after" });
        res.status(200).json({
            success: true,
            message: "Studio listing updated.",
            studio: updated,
        });
    }
    catch (error) {
        console.error("[studios/update] Error updating studio:", error);
        res.status(500).json({
            success: false,
            message: "Failed to update studio listing.",
        });
    }
}
studiosRouter.put("/:id", verifyAuthToken, (req, res) => handleStudioUpdate(req, res, false));
studiosRouter.patch("/:id", verifyAuthToken, (req, res) => handleStudioUpdate(req, res, true));
/**
 * DELETE /api/studios/:id
 * Deletes a studio listing after verifying host ownership.
 */
studiosRouter.delete("/:id", verifyAuthToken, async (req, res) => {
    const id = getParamId(req);
    const objectId = parseObjectId(id);
    if (!objectId) {
        res.status(400).json({
            success: false,
            message: "Invalid studio ID.",
        });
        return;
    }
    try {
        const studiosCollection = getStudiosCollection();
        const existing = await studiosCollection.findOne({ _id: objectId });
        if (!existing) {
            res.status(404).json({
                success: false,
                message: "Studio not found.",
            });
            return;
        }
        if (existing.ownerEmail !== req.user.email) {
            res.status(403).json({
                success: false,
                message: "Forbidden: You can only delete your own studio listings.",
            });
            return;
        }
        await studiosCollection.deleteOne({ _id: objectId });
        res.status(200).json({
            success: true,
            message: "Studio listing deleted.",
        });
    }
    catch (error) {
        console.error("[studios/delete] Error deleting studio:", error);
        res.status(500).json({
            success: false,
            message: "Failed to delete studio listing.",
        });
    }
});
export default studiosRouter;
//# sourceMappingURL=studios.routes.js.map