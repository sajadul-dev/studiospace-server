import "dotenv/config";
import { Collection, Db, MongoClient } from "mongodb";
import type {
  BookingDocument,
  ReviewDocument,
  StudioDocument,
  WishlistDocument,
} from "../models/studio.schema.js";

const DEFAULT_MONGODB_URI = "mongodb://127.0.0.1:27017/studiospace";
const DATABASE_NAME = "studiospace";

const mongoUri = process.env.MONGODB_URI?.trim() || DEFAULT_MONGODB_URI;

if (!process.env.MONGODB_URI?.trim()) {
  console.warn(
    "[db] MONGODB_URI is not set in environment. Falling back to local URI for studiospace."
  );
}

const client = new MongoClient(mongoUri, {
  serverSelectionTimeoutMS: 5000,
});

const db: Db = client.db(DATABASE_NAME);

let connected = false;

/**
 * Establishes a MongoDB connection and verifies connectivity to the `studiospace` database.
 */
export async function connectDB(): Promise<boolean> {
  if (connected) {
    return true;
  }

  try {
    await client.connect();
    await db.command({ ping: 1 });
    connected = true;
    await ensureIndexes();
    console.log(`[db] Connected to MongoDB database "${DATABASE_NAME}".`);
    return true;
  } catch (error) {
    connected = false;
    const message = error instanceof Error ? error.message : String(error);
    console.warn(`[db] Could not connect to MongoDB (${DATABASE_NAME}): ${message}`);
    return false;
  }
}

/**
 * Returns the active MongoDB `Db` instance targeting `studiospace`.
 */
export function getDB(): Db {
  return db;
}

/**
 * Returns the underlying `MongoClient` instance (used by Better Auth adapter).
 */
export function getMongoClient(): MongoClient {
  return client;
}

/**
 * Reports whether the initial/pinged MongoDB connection succeeded.
 */
export function isDBConnected(): boolean {
  return connected;
}

/**
 * Gracefully closes the MongoDB client connection.
 */
export async function closeDB(): Promise<void> {
  try {
    await client.close();
  } finally {
    connected = false;
  }
}

export function getStudiosCollection(): Collection<StudioDocument> {
  return db.collection<StudioDocument>("studios");
}

export function getBookingsCollection(): Collection<BookingDocument> {
  return db.collection<BookingDocument>("bookings");
}

export function getReviewsCollection(): Collection<ReviewDocument> {
  return db.collection<ReviewDocument>("reviews");
}

export function getWishlistsCollection(): Collection<WishlistDocument> {
  return db.collection<WishlistDocument>("wishlists");
}

/**
 * Ensures indexes exist for fast queries across studios, bookings, reviews, and wishlists.
 */
export async function ensureIndexes(): Promise<void> {
  try {
    await Promise.all([
      getStudiosCollection().createIndex({ category: 1, createdAt: -1 }),
      getStudiosCollection().createIndex({ ownerEmail: 1, createdAt: -1 }),
      getStudiosCollection().createIndex({ rating: -1, createdAt: -1 }),
      getBookingsCollection().createIndex({
        studioId: 1,
        date: 1,
        status: 1,
        startHour: 1,
        endHour: 1,
      }),
      getBookingsCollection().createIndex({ userEmail: 1, createdAt: -1 }),
      getBookingsCollection().createIndex({ hostEmail: 1, createdAt: -1 }),
      getReviewsCollection().createIndex({ studioId: 1, createdAt: -1 }),
      getWishlistsCollection().createIndex(
        { userEmail: 1, studioId: 1 },
        { unique: true }
      ),
    ]);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.warn(`[db] Could not ensure MongoDB indexes: ${message}`);
  }
}
