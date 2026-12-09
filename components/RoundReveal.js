import SongClip from "@/components/SongClip";
import { getAnswersToShow } from "@/lib/answers";
import { TIER_LABELS } from "@/lib/scoring";

/*
What to play: the answer itself for song prompts, a song from the album or
by the artist otherwise. Generic answers come back as "Title by Artist".
*/
function clipFor(prompt, result) {
  if (result.tier === "miss") return null;
  const name = result.matchedName ?? result.answer;
  const { type, artist } = prompt.lookup ?? {};
  if (type === "track" || type === "album") return { query: name, artist };
  if (type === "collab") return { query: artist, artist: name }; // a song they're both on
  const by = name.lastIndexOf(" by ");
  if (prompt.generic && by > 0) return { query: name.slice(0, by), artist: name.slice(by + 4) };
  return { query: name, artist: name };
}

// "Answered in 4s · +50 speed bonus"
function speedLine(result) {
  if (result.tier === "miss") return null;
  if (!result.speedBonus) return `Answered with the clock at zero · no speed bonus`;
  return `Answered in ${result.seconds}s · +${result.speedBonus} speed bonus`;
}

export default function RoundReveal({ prompt, result, isLastRound, onNext }) {
  const answersToShow = getAnswersToShow(prompt, result);

  const speed = speedLine(result);
  const clip = clipFor(prompt, result);

  let listTitle = "A better pull could've been…";
  if (result.tier === "miss") listTitle = "You could've pulled…";
  if (result.tier === "pull") listTitle = "Other great pulls";

  return (
    <div className={`reveal tier-${result.tier}`}>
      <div className="reveal-badge">
        <span className="reveal-label">{TIER_LABELS[result.tier]}</span>
        <span className="reveal-points">+{result.points}</span>
      </div>

      {result.tier === "miss" ? (
        <p className="reveal-answer">
          {result.skipped ? "Skipped. No points this round." : "Time's up! No correct answer this round."}
        </p>
      ) : (
        <p className="reveal-answer">
          You said <strong>{result.answer}</strong>
          {result.corrected && !result.verifiedOnline && (
            <span className="reveal-corrected"> (close enough, we counted it as {result.matchedName})</span>
          )}
        </p>
      )}

      {clip && <SongClip key={`${clip.query}|${clip.artist}`} query={clip.query} artist={clip.artist} />}

      {result.verifiedOnline && (
        <p className="reveal-note">
          Found on Deezer, ranked by its popularity there.
        </p>
      )}
      {speed && (
        <p className="reveal-speed">
          {result.basePoints} for the answer · {speed}
          {result.multiplier > 1 && <span className="reveal-multiplier"> · ×{result.multiplier} Extreme</span>}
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
