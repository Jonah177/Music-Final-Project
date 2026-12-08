import { TIER_LABELS } from "@/lib/scoring";
import { getAnswersToShow } from "@/lib/answers";

export default function RoundReveal({ prompt, result, isLastRound, onNext }) {
  const answersToShow = getAnswersToShow(prompt, result);

  let nextLabel = "Next question →";
  if (isLastRound) {
    nextLabel = "See results";
  }

  return (
    <div className={`reveal tier-${result.tier}`}>
      <div className="reveal-badge">
        <span className="reveal-label">{TIER_LABELS[result.tier]}</span>
        <span className="reveal-points">+{result.points}</span>
      </div>

      {result.answer !== "" && (
        <p className="reveal-answer">
          You said <strong>{result.answer}</strong>
        </p>
      )}
      {result.answer === "" && <p className="reveal-answer">Time ran out. No answer.</p>}

      {answersToShow.length > 0 && (
        <div className="answer-list">
          <h3>Other answers</h3>
          <ul>
            {answersToShow.map((answer) => (
              <li key={answer}>{answer}</li>
            ))}
          </ul>
        </div>
      )}

      <button type="button" className="btn" onClick={onNext} autoFocus>
        {nextLabel}
      </button>
    </div>
  );
}
