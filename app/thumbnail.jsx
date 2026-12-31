"use client";

import { useState } from "react";
import { BookOpen, ImageOff } from "lucide-react";
import { videoId } from "../lib/rules.mjs";

export function Thumbnail({ itemId, video, title, compact = false }) {
  const [failedSource, setFailedSource] = useState(null);
  // Saved lecture previews use opaque LMS IDs. Only the admin's unsaved URL is previewed directly.
  const source = itemId
    ? "/thumbnail/" + encodeURIComponent(itemId)
    : typeof video === "string" && /^[\w-]{11}$/.test(video)
      ? "https://i.ytimg.com/vi/" + video + "/hqdefault.jpg"
      : null;
  const valid = !!source;
  return (
    <div className={"thumbnail" + (compact ? " thumbnail-compact" : "")}>
      {valid && failedSource !== source ? (
        <img
          src={source}
          alt={title ? "Thumbnail for " + title : "Lecture thumbnail"}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setFailedSource(source)}
        />
      ) : (
        <div
          className="thumbnail-fallback"
          aria-label={valid ? "Thumbnail unavailable" : undefined}
        >
          {valid ? (
            <ImageOff size={22} aria-hidden="true" />
          ) : (
            <BookOpen size={28} aria-hidden="true" />
          )}
          {!compact && (
            <span>{valid ? "Preview unavailable" : "Course content"}</span>
          )}
        </div>
      )}
    </div>
  );
}

export function LectureUrlField() {
  const [url, setUrl] = useState("");
  const id = videoId(url.trim());
  return (
    <div className="lecture-url-field">
      <label>
        YouTube URL
        <input
          type="url"
          name="url"
          placeholder="https://www.youtube.com/watch?v=..."
          required
          value={url}
          onChange={(e) => setUrl(e.target.value)}
        />
      </label>
      {id ? (
        <div className="url-preview">
          <Thumbnail key={id} video={id} />
          <div>
            <strong>Lecture thumbnail</strong>
            <p>
              The preview uses the video's YouTube thumbnail. Check the video's
              embedding permissions before adding it.
            </p>
          </div>
        </div>
      ) : (
        <p className="field-hint">
          {url.trim()
            ? "Enter a supported YouTube video link."
            : "Paste a YouTube video link to preview its thumbnail."}
        </p>
      )}
    </div>
  );
}
