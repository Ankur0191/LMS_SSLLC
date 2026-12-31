"use client";
import { useEffect } from "react";
import { ShieldCheck } from "lucide-react";
import { youtubeEmbedUrl } from "../lib/rules.mjs";

export default function Watch({ item, video, user, title }) {
  useEffect(() => {
    let active = true;
    async function check() {
      try {
        const r = await fetch("/check?item=" + item, {
          cache: "no-store",
          signal: AbortSignal.timeout(8000),
        });
        if (active && !r.ok) location.replace("/");
      } catch {
        if (active) location.replace("/");
      }
    }
    const timer = setInterval(check, 30000);
    window.addEventListener("focus", check);
    return () => {
      active = false;
      clearInterval(timer);
      window.removeEventListener("focus", check);
    };
  }, [item]);
  return (
    <div className="lecture-media">
      <div className="player-frame">
        <iframe
          title={title || "Course lecture"}
          width={640}
          height={360}
          allowFullScreen
          allow="encrypted-media; fullscreen; picture-in-picture"
          src={youtubeEmbedUrl(video)}
        />
      </div>
      <div className="player-meta">
        <ShieldCheck size={16} aria-hidden="true" />
        <span>SSLLC session · {user.slice(0, 8)}</span>
        <span className="source-label">Video via YouTube</span>
      </div>
    </div>
  );
}
