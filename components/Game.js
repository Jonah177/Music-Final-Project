"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import VinylTimer from "@/components/VinylTimer";
import RoundReveal from "@/components/RoundReveal";
import Summary from "@/components/Summary";
import { GENRES } from "@/data/prompts";
import { ROUND_SECONDS } from "@/lib/config";
import { pickRounds } from "@/lib/questions";
import { scoreAnswer } from "@/lib/scoring";
import { getBestScore, saveBestScore } from "@/lib/storage";

export default function Game({ genreIds }) {
  const [phase, setPhase] = useState("ready");
  const [rounds, setRounds] = useState([]);
  const [roundIndex, setRoundIndex] = useState(0);
  const [input, setInput] = useState("");
  const [secondsLeft, setSecondsLeft] = useState(ROUND_SECONDS);
  const [results, setResults] = useState([]);
  const [previousBest, setPreviousBest] = useState(0);

  const currentPrompt = rounds[roundIndex];
  const genreNames = GENRES.filter((genre) => genreIds.includes(genre.id)).map((genre) => genre.label);

  let totalScore = 0;
  for (const result of results) {
    totalScore = totalScore + result.points;
  }

  useEffect(() => {
    if (phase !== "answering") {
      return;
    }

    if (secondsLeft === 0) {
      submitAnswer(input);
      return;
    }

    const timer = setTimeout(() => {
      setSecondsLeft(secondsLeft - 1);
    }, 1000);

    return () => clearTimeout(timer);
  }, [phase, secondsLeft]);

  function startRound() {
    setInput("");
    setSecondsLeft(ROUND_SECONDS);
    setPhase("answering");
  }

  function startGame() {
    setRounds(pickRounds(genreIds));
    setRoundIndex(0);
    setResults([]);
    startRound();
  }

  function submitAnswer(answer) {
    const result = scoreAnswer(currentPrompt, answer);
    setResults([...results, result]);
    setPhase("reveal");
  }

  function finishGame() {
    const best = getBestScore(genreIds);
    setPreviousBest(best);
    if (totalScore > best) {
      saveBestScore(genreIds, totalScore);
    }
    setPhase("done");
  }

  function nextRound() {
    if (roundIndex + 1 >= rounds.length) {
      finishGame();
    } else {
      setRoundIndex(roundIndex + 1);
      startRound();
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    submitAnswer(input);
  }

  if (phase === "ready") {
    return (
      <div className="panel center">
        <p className="eyebrow">Genres: {genreNames.join(" · ")}</p>
        <h2>Ready?</h2>
        <p className="muted">
          You get {ROUND_SECONDS} seconds per prompt. Give one answer. Go obscure, but it still has to be right.
        </p>
        <div className="actions center">
          <Link href="/" className="btn ghost">
            Change genres
          </Link>
          <button type="button" className="btn" onClick={startGame}>
            Start game
          </button>
        </div>
      </div>
    );
  }

  if (phase === "done") {
    return (
      <Summary
        results={results}
        totalScore={totalScore}
        previousBest={previousBest}
        onPlayAgain={startGame}
      />
    );
  }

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
        <h2 className="prompt-text">{currentPrompt.text}</h2>
      </div>

      {phase === "answering" && (
        <form className="answer-form" onSubmit={handleSubmit}>
          <input
            className="answer-input"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="Type your answer…"
            autoComplete="off"
            spellCheck="false"
            autoFocus
          />
          <button type="submit" className="btn">
            Lock it in
          </button>
        </form>
      )}

      {phase === "reveal" && (
        <RoundReveal
          prompt={currentPrompt}
          result={results[results.length - 1]}
          isLastRound={roundIndex + 1 >= rounds.length}
          onNext={nextRound}
        />
      )}
    </div>
  );
}
