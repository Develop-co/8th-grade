"use client";

import { useEffect, useState } from "react";
import { Check, Share2 } from "lucide-react";

const FORMAT: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" };

/** Shows a timestamp in the visitor's own time zone (UTC until hydrated). */
export function LocalDate({ iso }: { iso: string }) {
  const [text, setText] = useState(() => new Date(iso).toLocaleDateString("en-GB", { ...FORMAT, timeZone: "UTC" }));
  useEffect(() => {
    setText(new Date(iso).toLocaleDateString("en-GB", FORMAT));
  }, [iso]);
  return <time dateTime={iso}>{text}</time>;
}

/** Shares the current page with the system share sheet, or copies its link. */
export function ShareButton({ title, text, className }: { title: string; text: string; className: string }) {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");

  async function share() {
    const url = window.location.origin + window.location.pathname;
    try {
      if (navigator.share) {
        await navigator.share({ title, text, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setStatus("copied");
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return; // share sheet dismissed
      setStatus("failed");
    }
    setTimeout(() => setStatus("idle"), 2500);
  }

  return (
    <span className="relative">
      <button type="button" onClick={share} aria-label="Share this result" className={className}>
        {status === "copied" ? (
          <Check className="h-[18px] w-[18px]" aria-hidden="true" />
        ) : (
          <Share2 className="h-[18px] w-[18px]" aria-hidden="true" />
        )}
      </button>
      <span role="status" className="absolute right-0 top-11 z-30 whitespace-nowrap">
        {status !== "idle" ? (
          <span className="rounded-lg bg-ink px-2.5 py-1.5 text-[0.72rem] font-semibold text-white shadow-lg">
            {status === "copied" ? "Link copied" : "Couldn't share — copy the address bar link"}
          </span>
        ) : null}
      </span>
    </span>
  );
}
