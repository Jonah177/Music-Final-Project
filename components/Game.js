"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import VinylTimer from "@/components/VinylTimer";
import RoundReveal from "@/components/RoundReveal";
import Summary from "@/components/Summary";
import { GENRES } from "@/data/prompts";
import { ROUND_SECONDS } from "@/lib/config";
import { describeFilters } from "@/lib/filters";
import { pickRounds } from "@/lib/questions";
import { MAX_SPEED_BONUS, TIER_POINTS, scoreAnswer, speedBonus } from "@/lib/scoring";
import { getBestScore, saveBestScore } from "@/lib/storage";

/*
Phases: "ready" → ("answering" → "reveal") × rounds → "done"

While answering, a wrong guess doesn't end the round: it's listed under the
input and the clock keeps running until a correct answer or time runs out.
A correct answer scores its tier points plus a speed bonus.
*/

// Song/album prompts can accept unlisted answers that Deezer confirms.
function canCheckOnline(round) {
  return round.lookup?.type === "track" || round.lookup?.type === "album";
}

// Asks our API route whether Deezer knows this answer. Never throws.
async function checkOnline(round, answer) {
  try {
    const query = new URLSearchParams({ prompt: round.id, answer });
    if (round.roundEras) query.set("eras", round.roundEras.join(","));
    const response = await fetch(`/api/check-answer?${query}`);
    const body = await response.json();
    return response.ok ? body : { found: false, unavailable: true };
  } catch {
    return { found: false, unavailable: true };
  }
}

// What to tell the player about a wrong guess.
function missMessage(miss, round) {
  switch (miss.reason) {
    case "era":
      return `${miss.name} is on the list, but isn't from ${round.eraPhrase}.`;
    case "eraOnline":
      return `${miss.name} is real, but it came out in ${miss.year}.`;
    case "unavailable":
      return `Couldn't reach Deezer to check "${miss.text}". Try another answer.`;
    default:
      return `"${miss.text}" isn't on the list. Keep going!`;
  }
}

export default function Game({ filters }) {
  const [phase, setPhase] = useState("ready");
  const [rounds, setRounds] = useState([]);
  const [roundIndex, setRoundIndex] = useState(0);
  const [input, setInput] = useState("");
  const [secondsLeft, setSecondsLeft] = useState(ROUND_SECONDS);
  const [misses, setMisses] = useState([]); // wrong guesses this round
  const [checking, setChecking] = useState(false);
  const [results, setResults] = useState([]);
  const [previousBest, setPreviousBest] = useState(0);
  const deadline = useRef(0);
  const roundStart = useRef(0);
  const roundToken = useRef(0); // changes whenever a round ends, so late Deezer replies are ignored
  const inputRef = useRef(null);

  const round = rounds[roundIndex];
  const isLastRound = roundIndex + 1 >= rounds.length;
  const totalScore = results.reduce((sum, result) => sum + result.points, 0);

  /*
  Count down against a fixed deadline instead of chaining 1-second timeouts,
  so the clock stays accurate even if the browser throttles timers.
  */
  useEffect(() => {
    if (phase !== "answering") {
      return;
    }
    const interval = setInterval(() => {
      setSecondsLeft(Math.max(0, Math.ceil((deadline.current - Date.now()) / 1000)));
    }, 200);
    return () => clearInterval(interval);
  }, [phase]);

  useEffect(() => {
    if (phase === "answering" && secondsLeft === 0) {
      timeUp();
    }
  }, [phase, secondsLeft]); // eslint-disable-line react-hooks/exhaustive-deps

  function startRound() {
    const now = Date.now();
    roundStart.current = now;
    deadline.current = now + ROUND_SECONDS * 1000;
    roundToken.current++;
    setInput("");
    setMisses([]);
    setChecking(false);
    setSecondsLeft(ROUND_SECONDS);
    setPhase("answering");
  }

  function startGame() {
    setRounds(pickRounds(filters));
    setRoundIndex(0);
    setResults([]);
    startRound();
  }

  function finishRound(result, missList) {
    roundToken.current++;
    setChecking(false);
    setResults((previous) => [...previous, { ...result, attempts: missList.map((miss) => miss.text) }]);
    setPhase("reveal");
  }

  // A correct answer: tier points plus the speed bonus.
  function accept(result, missList) {
    const seconds = Math.min(ROUND_SECONDS, (Date.now() - roundStart.current) / 1000);
    const bonus = speedBonus(seconds, ROUND_SECONDS);
    finishRound(
      { ...result, basePoints: result.points, speedBonus: bonus, points: result.points + bonus, seconds: Math.ceil(seconds) },
      missList
    );
  }

  // Out of time. Whatever is still typed in the box gets one last check against the list.
  function timeUp() {
    const typed = input.trim();
    if (typed) {
      const last = scoreAnswer(round, typed);
      if (last.tier !== "miss") {
        finishRound({ ...last, basePoints: last.points, speedBonus: 0, seconds: ROUND_SECONDS }, misses);
        return;
      }
    }
    const missList = typed ? [...misses, { text: typed }] : misses;
    finishRound({ ...scoreAnswer(round, ""), timedOut: true, basePoints: 0, speedBonus: 0 }, missList);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const typed = input.trim();
    if (phase !== "answering" || checking || typed === "") {
      return;
    }

    const local = scoreAnswer(round, typed);
    if (local.tier !== "miss") {
      accept(local, misses);
      return;
    }

    let miss = { text: typed, reason: "notListed" };

    // On the full list, but not from the eras this round allows?
    const full = round.roundEras ? scoreAnswer(round.base, typed) : null;
    if (full && full.tier !== "miss") {
      miss = { text: typed, reason: "era", name: full.matchedName };
    } else if (canCheckOnline(round)) {
      const token = roundToken.current;
      setChecking(true);
      const online = await checkOnline(round, typed);
      if (token !== roundToken.current) {
        return; // the round ended (time ran out) while we were waiting
      }
      setChecking(false);

      if (online.found && !online.outOfEra) {
        accept(
          { ...local, tier: online.tier, points: TIER_POINTS[online.tier], matchedName: online.name, verifiedOnline: true },
          misses
        );
        return;
      }
      if (online.outOfEra) miss = { text: typed, reason: "eraOnline", name: online.name, year: online.year };
      if (online.unavailable) miss = { text: typed, reason: "unavailable" };
    }

    setMisses((previous) => [...previous, miss]);
    setInput("");
    inputRef.current?.focus();
  }

  function finishGame() {
    const best = getBestScore(filters);
    setPreviousBest(best);
    if (totalScore > best) {
      saveBestScore(filters, totalScore);
    }
    setPhase("done");
  }

  function nextRound() {
    if (isLastRound) {
      finishGame();
    } else {
      setRoundIndex(roundIndex + 1);
      startRound();
    }
  }

  if (phase === "ready") {
    return (
      <div className="panel center">
        <p className="eyebrow">{describeFilters(filters)}</p>
        <h2>Ready?</h2>
        <p className="muted">
          You get {ROUND_SECONDS} seconds per prompt. Wrong guesses don&apos;t end the round, so keep
          trying until you land a correct answer. Obscure answers score more, and answering fast earns
          up to {MAX_SPEED_BONUS} bonus points. Small typos are forgiven.
        </p>
        <div className="actions center">
          <Link href="/" className="btn ghost">
            Change filters
          </Link>
          <button type="button" className="btn" onClick={startGame} autoFocus>
            Start game
          </button>
        </div>
      </div>
    );
  }

  if (phase === "done") {
    return (
      <Summary
        rounds={rounds}
        results={results}
        totalScore={totalScore}
        previousBest={previousBest}
        onPlayAgain={startGame}
      />
    );
  }

  const genreLabel = GENRES.find((genre) => genre.id === round.genre)?.label;
  const latestMiss = misses[misses.length - 1];

  return (
    <div className="game">
      <div className="round-meta">
        <span>
          Round {roundIndex + 1} / {rounds.length}
        </span>
        <span>{totalScore} pts</span>
      </div>

      <div className="stage">
        <VinylTimer secondsLeft={secondsLeft} spinning={phase === "answering"} />
        <p className="prompt-genre">{genreLabel}</p>
        <h2 className="prompt-text">{round.text}</h2>
      </div>

      {phase === "answering" && (
        <>
          <form className="answer-form" onSubmit={handleSubmit}>
            <input
              ref={inputRef}
              className="answer-input"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder={misses.length > 0 ? "Try another answer…" : "Type your answer…"}
              aria-label="Your answer"
              autoComplete="off"
              spellCheck="false"
              autoFocus
            />
            <button type="submit" className="btn" disabled={checking}>
              {checking ? "Checking…" : "Lock it in"}
            </button>
          </form>

          <div className="guess-feedback" aria-live="polite">
            {/*{checking && <p className="checking">Not on our list. Checking Deezer…</p>}*/}
            {!checking && latestMiss && <p className="miss-message">{missMessage(latestMiss, round)}</p>}
            {misses.length > 0 && (
              <ul className="miss-list" aria-label="Wrong guesses so far">
                {misses.map((miss, index) => (
                  <li key={index}>{miss.text}</li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}

      {phase === "reveal" && (
        <RoundReveal
          prompt={round}
          result={results[results.length - 1]}
          isLastRound={isLastRound}
          onNext={nextRound}
        />
      )}
    </div>
  );
}
