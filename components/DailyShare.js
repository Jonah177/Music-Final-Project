"use client";

import { useState } from "react";
import { shareText } from "@/lib/daily";
import { TIER_LABELS } from "@/lib/scoring";

// The daily result line, with a button to copy it (or the phone's share sheet).
export default function DailyShare({ number, question, result }) {
  const [status, setStatus] = useState("");
  const text = shareText({
    number,
    question,
    tierLabel: result ? TIER_LABELS[result.tier] : "Didn't finish",
    points: result?.points ?? 0,
    seconds: result && result.tier !== "miss" ? result.seconds : null,
    url: typeof window === "undefined" ? "" : `${window.location.origin}/daily`,
  });

  async function share() {
    try {
      if (navigator.share && window.matchMedia("(pointer: coarse)").matches) {
        await navigator.share({ text });
        return;
      }
      await navigator.clipboard.writeText(text);
      setStatus("Copied! Paste it to your friends.");
    } catch {
      setStatus("Couldn't copy. Select the text above instead.");
    }
  }

  return (
    <div className="daily-share">
      <pre className="daily-share-text">{text}</pre>
      <button type="button" className="btn" onClick={share}>
        Share result
      </button>
      {status && <p className="muted daily-share-status">{status}</p>}
    </div>
  );
}
