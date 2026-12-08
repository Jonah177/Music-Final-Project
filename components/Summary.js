import Link from "next/link";
import { TIER_LABELS } from "@/lib/scoring";

export default function Summary({ results, totalScore, previousBest, onPlayAgain }) {
  let bestMessage = `Your best for these genres: ${previousBest}`;
  if (totalScore > previousBest) {
    bestMessage = "New best score for these genres!";
  }

  return (
    <div className="panel summary">
      <p className="eyebrow">Game over</p>
      <h2 className="summary-score">{totalScore}</h2>
      <p className="muted">{bestMessage}</p>

      <ol className="summary-list">
        {results.map((result) => (
          <li key={result.question} className={`tier-${result.tier}`}>
            <div>
              <p className="summary-prompt">{result.question}</p>
              <p className="summary-answer">{result.answer || "No answer"}</p>
            </div>
            <div className="summary-tier">
              <span>{TIER_LABELS[result.tier]}</span>
              <strong>+{result.points}</strong>
            </div>
          </li>
        ))}
      </ol>

      <div className="actions center">
        <Link href="/" className="btn ghost">
          Change genres
        </Link>
        <button type="button" className="btn" onClick={onPlayAgain}>
          Play again
        </button>
      </div>
    </div>
  );
}
