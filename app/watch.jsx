"use client";
import { useEffect } from "react";
export default function Watch({ item, video, user }) {
  useEffect(() => {
    async function check() {
      try {
        const r = await fetch("/check?item=" + item, {
          cache: "no-store",
          signal: AbortSignal.timeout(8000),
        });
        if (!r.ok) location.replace("/");
      } catch {
        location.replace("/");
      }
    }
    const timer = setInterval(check, 30000);
    window.addEventListener("focus", check);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", check);
    };
  }, [item]);
  return (
    <>
      <iframe
        title="Course lecture"
        allowFullScreen
        allow="encrypted-media; fullscreen"
        src={"https://www.youtube-nocookie.com/embed/" + video}
      />
      <p>SSLLC · Student reference {user.slice(0, 8)}</p>
    </>
  );
}
