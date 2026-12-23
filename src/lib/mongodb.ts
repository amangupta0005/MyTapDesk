import mongoose from "mongoose";
import { getMongoUri } from "./env";

interface MongooseCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
}

declare global {
  // eslint-disable-next-line no-var
  var __mongooseCache: MongooseCache | undefined;
}

const cached: MongooseCache = globalThis.__mongooseCache ?? {
  conn: null,
  promise: null,
};

if (!globalThis.__mongooseCache) {
  globalThis.__mongooseCache = cached;
}

export async function connectToDatabase(): Promise<typeof mongoose> {
  if (cached.conn) {
    return cached.conn;
  }

  if (!cached.promise) {
    const uri = getMongoUri();
    cached.promise = mongoose
      .connect(uri, {
        bufferCommands: false,
        maxPoolSize: 5,
      })
      .then((instance) => {
        console.log(
          `[mongodb] Connected to MongoDB Atlas (db: ${instance.connection.name || "default"})`
        );
        return instance;
      });
  }

  try {
    cached.conn = await cached.promise;
    console.log("Connection connected")
  } catch (err) {
    cached.promise = null;
    throw err;
  }

  return cached.conn;
}
