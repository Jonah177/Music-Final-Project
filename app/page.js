import FilterPicker from "@/components/FilterPicker";
import { ROUND_COUNT, ROUND_SECONDS } from "@/lib/config";
import { TIER_ORDER, TIER_LABELS, TIER_POINTS, MAX_SPEED_BONUS } from "@/lib/scoring";

export default function HomePage() {
  return (
    <div className="home">
      <section className="hero">
        <p className="eyebrow">Music trivia</p>
        <h1>
          Everybody knows the hits.
          <br />
          <em>How big a fan are you?</em>
        </h1>
        <p className="lede">
          {ROUND_COUNT} prompts, {ROUND_SECONDS} seconds each. Keep guessing until you land a correct
          answer. The more obscure it is, and the faster you get it, the more it's worth.
        </p>
      </section>

      <section className="tier-legend">
        {TIER_ORDER.map((tier) => (
          <div key={tier} className={`tier-chip tier-${tier}`}>
            <strong>{TIER_LABELS[tier]}</strong>
            <span>{TIER_POINTS[tier]} pts</span>
          </div>
        ))}
      </section>
      <p className="speed-note">
        + up to {MAX_SPEED_BONUS} speed bonus points for answering fast
      </p>

      <FilterPicker />
    </div>
  );
}
