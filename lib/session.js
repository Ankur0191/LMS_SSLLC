import { cookies } from "next/headers";
import { db, digest } from "./store.mjs";
export async function current() {
  const raw = (await cookies()).get("ssllc")?.value;
  if (!raw) return null;
  return (await db())
    .collection("users")
    .findOne({
      active: true,
      session: digest(raw),
      until: { $gt: new Date() },
    });
}
