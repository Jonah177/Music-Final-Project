import GenrePicker from "@/components/GenrePicker";
import { ROUND_COUNT, ROUND_SECONDS } from "@/lib/config";
import { TIER_ORDER, TIER_LABELS } from "@/lib/scoring";

export default function HomePage() {
  return (
    <div className="home">
      <section className="hero">
        <p className="eyebrow">Music trivia</p>
        <h1>
          Everybody knows the hits.
          <br />
          <em>How much do you know?</em>
        </h1>
        <p className="lede">
          {ROUND_COUNT} prompts. {ROUND_SECONDS} seconds each. One answer per prompt. The more
          obscure your (correct) answer, the better.
        </p>
      </section>

      <section className="tier-legend">
        {TIER_ORDER.map((tier) => (
          <div key={tier} className={`tier-chip tier-${tier}`}>
            <strong>{TIER_LABELS[tier]}</strong>
          </div>
        ))}
      </section>

      <GenrePicker />
    </div>
  );
}
