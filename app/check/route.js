import { current } from "../../lib/session";
import { db } from "../../lib/store.mjs";
export async function GET(req) {
  const user = await current();
  const d = await db();
  const item =
    user &&
    (await d
      .collection("items")
      .findOne({ _id: new URL(req.url).searchParams.get("item") }));
  const ok =
    item &&
    (user.admin ||
      (await d
        .collection("access")
        .findOne({
          course: item.course,
          student: user._id,
          revoked: false,
          expires: { $gt: new Date() },
        })));
  return new Response(null, {
    status: ok ? 204 : 403,
    headers: { "Cache-Control": "no-store" },
  });
}
