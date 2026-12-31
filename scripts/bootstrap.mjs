import { db, hash } from "../lib/store.mjs";
import { z } from "zod";
const email = z.email().parse(process.env.ADMIN_EMAIL?.trim().toLowerCase());
const password = z.string().min(14).max(128).parse(process.env.ADMIN_PASSWORD);
const d = await db();
try {
  const result = await d
    .collection("users")
    .updateOne(
      { _id: "admin" },
      {
        $setOnInsert: {
          email,
          name: "Administrator",
          admin: true,
          active: true,
          secret: await hash(password),
        },
      },
      { upsert: true },
    );
  console.log(
    result.upsertedCount
      ? "Administrator created"
      : "Already configured. No changes.",
  );
} finally {
  await d.client.close();
}
