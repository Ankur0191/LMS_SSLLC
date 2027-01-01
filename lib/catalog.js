import "server-only";
import { unstable_cache } from "next/cache";
import { db, digest, token } from "./store.mjs";

// A fresh test server may use a different temporary database at the same URL.
const uri = process.env.MONGODB_URI || "";
const namespace = uri.endsWith("/ssllc_test") ? token() : digest(uri);

// Cache catalog fields only. Never include video IDs, exam questions,
// student records, permissions or session-specific data in the shared entry.
const readCatalog = unstable_cache(
  async () => {
    const d = await db();
    const [courses, rows] = await Promise.all([
      d
        .collection("courses")
        .find(
          {},
          { projection: { title: 1, description: 1 }, sort: { created: -1 } },
        )
        .toArray(),
      d
        .collection("items")
        .find(
          {},
          {
            projection: { title: 1, module: 1, course: 1, kind: 1 },
            sort: { created: 1 },
          },
        )
        .toArray(),
    ]);
    return { courses, rows };
  },
  ["ssllc-catalog-v1", namespace],
  { tags: ["ssllc-catalog"], revalidate: 300 },
);

export async function visibleCatalog(admin, active) {
  if (!admin && !active.length) return { courses: [], rows: [] };
  const { courses, rows } = await readCatalog();
  const ids = new Set(active.map((g) => g.course));
  return {
    courses: admin ? courses : courses.filter((c) => ids.has(c._id)),
    rows: admin ? rows : rows.filter((i) => ids.has(i.course)),
  };
}
