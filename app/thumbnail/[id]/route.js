import { createHash } from "node:crypto";
import { current } from "../../../lib/session";
import { db } from "../../../lib/store.mjs";
import { allowed } from "../../../lib/rules.mjs";

const privateHeaders = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
};
const deny = (status) =>
  new Response(null, { status, headers: privateHeaders });

export async function GET(_request, { params }) {
  const { id } = await params;
  if (
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)
  )
    return deny(404);
  const user = await current();
  if (!user) return deny(403);
  const d = await db();
  const lesson = await d
    .collection("items")
    .findOne(
      { _id: id, kind: "Lecture" },
      { projection: { course: 1, video: 1 } },
    );
  if (!lesson || !/^[\w-]{11}$/.test(lesson.video || "")) return deny(404);
  if (
    !user.admin &&
    !allowed(
      await d
        .collection("access")
        .findOne({ student: user._id, course: lesson.course }),
    )
  )
    return deny(403);
  try {
    // Only the official static thumbnail is cached, never video media or a user-specific response.
    const upstream = await fetch(
      "https://i.ytimg.com/vi/" + lesson.video + "/hqdefault.jpg",
      {
        redirect: "error",
        next: { revalidate: 3600 },
        signal: AbortSignal.timeout(5000),
      },
    );
    if (
      !upstream.ok ||
      upstream.headers.get("content-type")?.split(";")[0] !== "image/jpeg"
    )
      return deny(404);
    const bytes = await upstream.arrayBuffer();
    if (bytes.byteLength > 512 * 1024 || bytes.byteLength === 0)
      return deny(404);
    const tag =
      '"' +
      createHash("sha256")
        .update(bytes instanceof ArrayBuffer ? new Uint8Array(bytes) : bytes)
        .digest("base64url") +
      '"';
    const headers = {
      ...privateHeaders,
      "Cache-Control": "private, no-cache, must-revalidate",
      Vary: "Cookie",
      ETag: tag,
      "Content-Type": "image/jpeg",
    };
    if (_request.headers.get("if-none-match") === tag)
      return new Response(null, { status: 304, headers });
    return new Response(bytes, {
      headers,
    });
  } catch {
    return deny(502);
  }
}
