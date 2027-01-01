"use client";
import { useFormStatus } from "react-dom";
import { useEffect, useState } from "react";
export function Submit({ children, label, op }) {
  const { pending } = useFormStatus();
  const action =
    {
      login: "Signing in…",
      logout: "Signing out…",
      submit: "Submitting…",
      student: "Creating account…",
      grant: "Updating access…",
      course: "Creating course…",
      ticket: "Sending…",
      reply: "Sending…",
    }[op] || "Saving…";
  return (
    <button
      type="submit"
      disabled={pending}
      aria-busy={pending}
      aria-label={pending ? action : label}
      title={label}
    >
      {pending ? (
        <>
          <i className="busy-ring" aria-hidden="true" />
          <span role="status" className="busy-text">
            {action}
          </span>
        </>
      ) : (
        children
      )}
    </button>
  );
}
export function NavigationFeedback() {
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let timer;
    function reset() {
      clearTimeout(timer);
      setBusy(false);
    }
    function start(e) {
      const link = e.target.closest?.("a[href]");
      if (
        !link ||
        e.defaultPrevented ||
        e.button !== 0 ||
        e.metaKey ||
        e.ctrlKey ||
        e.shiftKey ||
        e.altKey ||
        link.target ||
        link.hasAttribute("download") ||
        link.origin !== location.origin ||
        link.hash
      )
        return;
      reset();
      setBusy(true);
      timer = setTimeout(reset, 15000);
    }
    document.addEventListener("click", start);
    window.addEventListener("pageshow", reset);
    window.addEventListener("pagehide", reset);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("click", start);
      window.removeEventListener("pageshow", reset);
      window.removeEventListener("pagehide", reset);
    };
  }, []);
  return busy ? (
    <div
      role="progressbar"
      aria-label="Loading page"
      className="route-progress"
    />
  ) : null;
}
