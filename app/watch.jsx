"use client";
import { useEffect, useState } from "react";
import {
  Maximize2,
  Minimize2,
  Play,
  RotateCw,
  ShieldCheck,
} from "lucide-react";
import { youtubeEmbedUrl } from "../lib/rules.mjs";

export default function Watch({ item, video, user, title }) {
  const [expanded, setExpanded] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [slow, setSlow] = useState(false);
  const [missing, setMissing] = useState(false);
  useEffect(() => {
    if (!expanded) return;
    const escape = (e) => {
      if (e.key === "Escape") setExpanded(false);
    };
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [expanded]);
  useEffect(() => {
    if (!attempt || loaded) return;
    const timer = setTimeout(() => setSlow(true), 10000);
    return () => clearTimeout(timer);
  }, [attempt, loaded]);
  function start() {
    setLoaded(false);
    setSlow(false);
    setAttempt((n) => n + 1);
  }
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
    <div className={expanded ? "lecture-media theatre" : "lecture-media"}>
      <div className="player-frame">
        {!attempt ? (
          <button
            type="button"
            className="lecture-poster"
            aria-label="Play lecture"

            onClick={start}
          >
            {!missing && (
              <img
                src={"/thumbnail/" + encodeURIComponent(item)}
                alt=""
                onError={() => setMissing(true)}
              />
            )}
            <span>
              <Play size={26} fill="currentColor" />
            </span>
          </button>
        ) : (
          <iframe
            key={attempt}
            title={title || "Course lecture"}
            width="100%"
            allowFullScreen
            allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
            referrerPolicy="strict-origin-when-cross-origin"
            onLoad={() => setLoaded(true)}
            src={youtubeEmbedUrl(video) + "&autoplay=1"}
          />
        )}
      </div>
      {attempt > 0 && (
        <div className="player-tools">
          <span role="status" className="busy-text">
            {!loaded && !slow ? (
              <>
                <i className="busy-ring" />
                Loading video…
              </>
            ) : slow && !loaded ? (
              "Taking longer than expected."
            ) : null}
          </span>
          <button
            type="button"
            aria-pressed={expanded}
            onClick={() => setExpanded((v) => !v)}
          >
            {expanded ? (
              <>
                <Minimize2 size={16} />
                Restore
              </>
            ) : (
              <>
                <Maximize2 size={16} />
                Expand
              </>
            )}
          </button>
          <button type="button" onClick={start}>
            <RotateCw size={15} />
            Reload player
          </button>
        </div>
      )}
      <div className="player-meta">
        <ShieldCheck size={16} aria-hidden="true" />
        <span>SSLLC session · {user.slice(0, 8)}</span>
        <span className="source-label">Video via YouTube</span>
      </div>
    </div>
  );
}
