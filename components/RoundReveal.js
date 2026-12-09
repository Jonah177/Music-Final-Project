import { TIER_LABELS } from "@/lib/scoring";

// "Answered in 4s · +50 speed bonus"
function speedLine(result) {
  if (result.tier === "miss") return null;
  if (!result.speedBonus) return `Answered with the clock at zero · no speed bonus`;
  return `Answered in ${result.seconds}s · +${result.speedBonus} speed bonus`;
}
import { getAnswersToShow } from "@/lib/answers";

export default function RoundReveal({ prompt, result, isLastRound, onNext }) {
  const answersToShow = getAnswersToShow(prompt, result);

  const speed = speedLine(result);

  let listTitle = "You could have gone deeper with";
  if (result.tier === "miss") listTitle = "Some answers on the list";
  if (result.tier === "obscure") listTitle = "Other deep cuts";

  return (
    <div className={`reveal tier-${result.tier}`}>
      <div className="reveal-badge">
        <span className="reveal-label">{TIER_LABELS[result.tier]}</span>
        <span className="reveal-points">+{result.points}</span>
      </div>

      {result.tier === "miss" ? (
        <p className="reveal-answer">Time&apos;s up! No correct answer this round.</p>
      ) : (
        <p className="reveal-answer">
          You said <strong>{result.answer}</strong>
          {result.corrected && !result.verifiedOnline && (
            <span className="reveal-corrected"> (close enough, we counted it as {result.matchedName})</span>
          )}
        </p>
      )}

      {/*{result.verifiedOnline && (*/}
      {/*  <p className="reveal-note">*/}
      {/*    Not on our list, but Deezer confirms <strong>{result.matchedName}</strong> is real. Ranked by its*/}
      {/*    popularity on Deezer.*/}
      {/*  </p>*/}
      {/*)}*/}
      {speed && (
        <p className="reveal-speed">
          {result.basePoints} for the answer · {speed}
        </p>
      )}
      {result.attempts.length > 0 && (
        <p className="reveal-note">
          {result.tier === "miss" ? "You tried" : "Before that you tried"}: {result.attempts.join(", ")}
        </p>
      )}

      {answersToShow.length > 0 && (
        <div className="answer-list">
          <h3>{listTitle}</h3>
          <ul>
            {answersToShow.map((answer) => (
              <li key={answer.name} className={`tier-${answer.tier}`}>
                <span>{answer.name}</span>
                <span className="answer-tier">{TIER_LABELS[answer.tier]}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <button type="button" className="btn" onClick={onNext} autoFocus>
        {isLastRound ? "See results" : "Next question →"}
      </button>
    </div>
  );
}
