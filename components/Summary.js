import Link from "next/link";
import DailyShare from "@/components/DailyShare";
import { TIER_LABELS, RESULT_TIERS, MAX_POINTS_PER_ROUND } from "@/lib/scoring";
import { getRankedAnswers } from "@/lib/answers";

// A fun title for the final score, as a share of the maximum possible.
function getRank(totalScore, maxScore) {
  const share = maxScore === 0 ? 0 : totalScore / maxScore;
  if (share >= 0.85) return "Crate digger";
  if (share >= 0.65) return "B-side connoisseur";
  if (share >= 0.45) return "Album listener";
  if (share >= 0.25) return "Radio regular";
  return "Top 40 tourist";
}

function ReviewItem({ prompt, result, number }) {
  const ranked = getRankedAnswers(prompt);

  // An answer found on Deezer that the answer list doesn't include: slot it in at the top of its tier.
  if (result.verifiedOnline && !ranked.some((answer) => answer.name === result.matchedName)) {
    const at = ranked.findIndex((answer) => answer.tier === result.tier);
    ranked.splice(at === -1 ? ranked.length : at, 0, { name: result.matchedName, tier: result.tier });
  }

  return (
    <li className={`review-item tier-${result.tier}`}>
      <details>
        <summary>
          <span className="review-number">{number}</span>
          <span className="review-main">
            <span className="summary-prompt">{result.question}</span>
            <span className="summary-answer">
              {result.answer || "No answer"}
              {(result.corrected || result.verifiedOnline) && result.matchedName !== result.answer && (
                <span className="muted"> → {result.matchedName}</span>
              )}
            </span>
          </span>
          <span className="summary-tier">
            <span>{TIER_LABELS[result.tier]}</span>
            <strong>+{result.points}</strong>
            {result.speedBonus > 0 && <span className="summary-speed">incl. +{result.speedBonus * (result.multiplier ?? 1)} speed</span>}
          </span>
        </summary>

        <div className="review-answers">
          {result.tier !== "miss" && (
            <p className="muted review-caption">
              Answered in {result.seconds}s{result.attempts.length > 0 ? ` after ${result.attempts.length} wrong guess${result.attempts.length === 1 ? "" : "es"} (${result.attempts.join(", ")})` : ""}.
            </p>
          )}
          {result.tier === "miss" && result.attempts.length > 0 && (
            <p className="muted review-caption">You tried: {result.attempts.join(", ")}</p>
          )}
          {prompt.generic ? (
            <p className="muted review-caption">Any {prompt.generic.noun} {prompt.generic.when} on Deezer counts.</p>
          ) : (
            <p className="muted review-caption">All {ranked.length} answers, most niche first</p>
          )}
          <ol>
            {ranked.map((answer) => {
              const isYours = answer.name === result.matchedName;
              return (
                <li
                  key={answer.name}
                  className={`tier-${answer.tier}${isYours ? " is-yours" : ""}`}
                >
                  <span>
                    {answer.name}
                    {isYours && (
                      <span className="yours-tag">
                        {result.verifiedOnline ? "your answer · via Deezer" : "your answer"}
                      </span>
                    )}
                  </span>
                  <span className="answer-tier">{TIER_LABELS[answer.tier]}</span>
                </li>
              );
            })}
          </ol>
        </div>
      </details>
    </li>
  );
}

export default function Summary({ rounds, results, totalScore, previousBest, onPlayAgain, daily = null }) {
  const maxScore = results.reduce((sum, result) => sum + MAX_POINTS_PER_ROUND * (result.multiplier ?? 1), 0);

  let bestMessage = `Your best with these filters: ${previousBest}`;
  if (totalScore > previousBest) {
    bestMessage = "New best score with these filters!";
  }

  const totalSpeed = results.reduce((sum, result) => sum + (result.speedBonus ?? 0) * (result.multiplier ?? 1), 0);

  const tierCounts = [...RESULT_TIERS].reverse().concat("miss").map((tier) => ({
    tier,
    count: results.filter((result) => result.tier === tier).length,
  }));

  return (
    <div className="panel summary">
      <p className="eyebrow">{daily ? `Daily challenge #${daily.number}` : "Game over"}</p>
      <h2 className="summary-score">
        {totalScore}
        <span className="summary-max"> / {maxScore}</span>
      </h2>
      <p className="summary-rank">{getRank(totalScore, maxScore)}</p>
      {totalSpeed > 0 && <p className="muted">Including {totalSpeed} speed bonus points</p>}
      {daily ? <DailyShare number={daily.number} question={rounds[0].text} result={results[0]} /> : <p className="muted">{bestMessage}</p>}

      <div className="tier-tally">
        {tierCounts.map(({ tier, count }) => (
          <span key={tier} className={`tally-chip tier-${tier}`}>
            {TIER_LABELS[tier]} <strong>{count}</strong>
          </span>
        ))}
      </div>

      <h3 className="review-heading">Review your answers</h3>
      <p className="muted review-hint">Tap a question to see every answer, ranked from most niche to most common.</p>

      <ol className="summary-list">
        {results.map((result, index) => (
          <ReviewItem key={result.promptId} prompt={rounds[index]} result={result} number={index + 1} />
        ))}
      </ol>

      <div className="actions center">
        {daily ? (
          <Link href="/" className="btn ghost">
            Play a full game
          </Link>
        ) : (
          <>
            <Link href="/" className="btn ghost">
              Change filters
            </Link>
            <button type="button" className="btn" onClick={onPlayAgain}>
              Play again
            </button>
          </>
        )}
      </div>
    </div>
  );
}
