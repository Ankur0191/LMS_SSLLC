import { timingSafeEqual } from "node:crypto";
import { digest, hash } from "./store.mjs";

// Called after login throttling. The configured password never overrides a saved one.
export async function loginAccount(users, email, password, env = process.env) {
  const account = await users.findOne({ email });
  if (account) return account.active ? account : null;
  const initial = env.ADMIN_PASSWORD;
  if (
    env.VERCEL_ENV === "preview" ||
    email !== env.ADMIN_EMAIL?.trim().toLowerCase() ||
    !initial ||
    initial.length < 14 ||
    initial.length > 128 ||
    !timingSafeEqual(
      Buffer.from(digest(initial)),
      Buffer.from(digest(password)),
    )
  )
    return null;
  if (await users.findOne({}, { projection: { _id: 1 } })) return null;
  // The fixed admin ID makes concurrent first logins safe.
  await users.updateOne(
    { _id: "admin" },
    {
      $setOnInsert: {
        email,
        name: "Administrator",
        admin: true,
        active: true,
        secret: await hash(initial),
      },
    },
    { upsert: true },
  );
  return users.findOne({ _id: "admin", email, active: true, admin: true });
}
