import { MongoClient } from "mongodb";
import { z } from "zod";
async function verify() {
  const uri = process.env.MONGODB_URI;
  if (!uri || !/^mongodb(\+srv)?:\/\/[^/]+\/[^/?#]+(?:\?.*)?$/.test(uri)) {
    console.error("Set MONGODB_URI including an explicit database name.");
    return false;
  }
  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 7000 });
  try {
    await client.connect();
    const d = client.db();
    await d.command({ ping: 1 });
    const admin = await d
      .collection("users")
      .findOne(
        { _id: "admin", active: true, admin: true },
        { projection: { _id: 1 } },
      );
    if (!admin) {
      console.error("Database reachable. No active super admin.");
      const ready =
        z.email().safeParse(process.env.ADMIN_EMAIL).success &&
        z.string().min(14).max(128).safeParse(process.env.ADMIN_PASSWORD)
          .success;
      console.error(
        ready
          ? "Run npm run bootstrap once."
          : "Supply ADMIN_EMAIL and ADMIN_PASSWORD (14–128 characters) locally before bootstrap.",
      );
      return false;
    }
    console.log(
      "Database reachable and active super admin found. Check write access separately.",
    );
    return true;
  } finally {
    await client.close();
  }
}
verify()
  .then((ok) => {
    if (!ok) process.exitCode = 1;
  })
  .catch(() => {
    console.error(
      "Database check failed. Check URI, database permissions and Atlas network access.",
    );
    process.exitCode = 1;
  });
