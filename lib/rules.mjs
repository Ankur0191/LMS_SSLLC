export function videoId(input) {
  let u;
  try {
    u = new URL(input);
  } catch {
    return null;
  }
  if (u.protocol !== "https:") return null;
  const id =
    u.hostname === "youtu.be"
      ? u.pathname.slice(1)
      : ["www.youtube.com", "youtube.com", "m.youtube.com"].includes(u.hostname)
        ? u.pathname === "/watch"
          ? u.searchParams.get("v")
          : u.pathname.match(/^\/(?:embed|shorts)\/([\w-]+)$/)?.[1]
        : null;
  return /^[\w-]{11}$/.test(id || "") ? id : null;
}
export function allowed(grant, now = new Date()) {
  return !!grant && !grant.revoked && grant.expires > now;
}
export function complete(items, results) {
  return (
    items.length > 0 &&
    items.every((i) => results.some((r) => r.item === i._id && r.passed))
  );
}
export function expiry(day) {
  return new Date(day + "T23:59:59.999+05:30");
}

export function youtubeEmbedUrl(video) {
  if (typeof video !== "string" || !/^[\w-]{11}$/.test(video)) return undefined;
  // rel=0 limits recommendations to this channel; YouTube does not support removing them.
  return (
    "https://www.youtube-nocookie.com/embed/" + video + "?rel=0&playsinline=1"
  );
}
