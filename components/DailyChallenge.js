"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import DailyShare from "@/components/DailyShare";
import Game from "@/components/Game";
import { dailyNumber, dailyPrompt, todayKey } from "@/lib/daily";
import { EMPTY_FILTERS } from "@/lib/filters";
import { TIER_LABELS } from "@/lib/scoring";
import { getDaily } from "@/lib/storage";

/*
Today's question depends on the player's own date, so it's worked out in the
browser after the page loads. Someone who already played (or started and
reloaded) sees their result instead of a second try.
*/
export default function DailyChallenge() {
  const [state, setState] = useState(null);

  useEffect(() => {
    const key = todayKey();
    setState({ key, number: dailyNumber(key), prompt: dailyPrompt(key), saved: getDaily(key) });
  }, []);

  if (!state) return <div className="panel center muted">Loading today&apos;s question…</div>;

  const { key, number, prompt, saved } = state;
  if (!saved?.started) {
    return <Game filters={EMPTY_FILTERS} daily={{ key, number, prompt }} />;
  }

  const result = saved.result ?? null;
  return (
    <div className="panel center">
      <p className="eyebrow">Daily challenge #{number}</p>
      <h2>You&apos;ve played today</h2>
      <p className="muted">{prompt.text}</p>
      {result ? (
        <p className="daily-done">
          You said <strong>{result.answer || "nothing"}</strong>: {TIER_LABELS[result.tier]}, {result.points} pts
        </p>
      ) : (
        <p className="daily-done">You started but didn&apos;t finish, so today counts as 0.</p>
      )}
      <DailyShare number={number} question={prompt.text} result={result} />
      <p className="muted">A new question comes out at midnight.</p>
      <div className="actions center">
        <Link href="/" className="btn ghost">
          Play a full game
        </Link>
      </div>
    </div>
  );
}
