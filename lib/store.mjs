import { MongoClient } from "mongodb";
import { randomBytes, scrypt, timingSafeEqual, createHash } from "node:crypto";
import { promisify } from "node:util";
export const token = () => randomBytes(32).toString("hex");
export const digest = (s) => createHash("sha256").update(s).digest("hex");
export async function hash(password, salt = token()) {
  const key = await promisify(scrypt)(password, salt, 64, {
    N: 32768,
    r: 8,
    p: 3,
    maxmem: 64 * 1024 * 1024,
  });
  return salt + "." + key.toString("hex");
}
export async function matches(password, saved) {
  const value = await hash(password, saved?.split(".")[0]);
  return !!saved && timingSafeEqual(Buffer.from(value), Buffer.from(saved));
}
export function db() {
  if (!process.env.MONGODB_URI) throw Error("Configure MONGODB_URI");
  return (globalThis.ssllc ??= connect().catch((e) => {
    delete globalThis.ssllc;
    throw e;
  }));
}
async function connect() {
  const client = await new MongoClient(process.env.MONGODB_URI, {
    maxPoolSize: 20,
    serverSelectionTimeoutMS: 7000,
  }).connect();
  const d = client.db();
  try {
    await Promise.all([
      d.collection("users").createIndex({ email: 1 }, { unique: true }),
      d
        .collection("users")
        .createIndex({ session: 1 }, { unique: true, sparse: true }),
      d
        .collection("access")
        .createIndex({ student: 1, course: 1 }, { unique: true }),
      d
        .collection("limits")
        .createIndex({ until: 1 }, { expireAfterSeconds: 0 }),
      d
        .collection("work")
        .createIndex({ student: 1, item: 1 }, { unique: true }),
      d.collection("items").createIndex({ course: 1, created: 1 }),
      d
        .collection("certificates")
        .createIndex({ student: 1, course: 1 }, { unique: true }),
      d.collection("events").createIndex({ created: -1 }),
    ]);
    return d;
  } catch (e) {
    await client.close();
    throw e;
  }
}
