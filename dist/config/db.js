import "dotenv/config";
import { MongoClient } from "mongodb";
const DEFAULT_MONGODB_URI = "mongodb://127.0.0.1:27017/studiospace";
const DATABASE_NAME = "studiospace";
const mongoUri = process.env.MONGODB_URI?.trim() || DEFAULT_MONGODB_URI;
if (!process.env.MONGODB_URI?.trim()) {
    console.warn("[db] MONGODB_URI is not set in environment. Falling back to local URI for studiospace.");
}
const client = new MongoClient(mongoUri, {
    serverSelectionTimeoutMS: 5000,
});
const db = client.db(DATABASE_NAME);
let connected = false;
/**
 * Establishes a MongoDB connection and verifies connectivity to the `studiospace` database.
 */
export async function connectDB() {
    if (connected) {
        return true;
    }
    try {
        await client.connect();
        await db.command({ ping: 1 });
        connected = true;
        console.log(`[db] Connected to MongoDB database "${DATABASE_NAME}".`);
        return true;
    }
    catch (error) {
        connected = false;
        const message = error instanceof Error ? error.message : String(error);
        console.warn(`[db] Could not connect to MongoDB (${DATABASE_NAME}): ${message}`);
        return false;
    }
}
/**
 * Returns the active MongoDB `Db` instance targeting `studiospace`.
 */
export function getDB() {
    return db;
}
/**
 * Returns the underlying `MongoClient` instance (used by Better Auth adapter).
 */
export function getMongoClient() {
    return client;
}
/**
 * Reports whether the initial/pinged MongoDB connection succeeded.
 */
export function isDBConnected() {
    return connected;
}
/**
 * Gracefully closes the MongoDB client connection.
 */
export async function closeDB() {
    try {
        await client.close();
    }
    finally {
        connected = false;
    }
}
//# sourceMappingURL=db.js.map