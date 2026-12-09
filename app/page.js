import Link from "next/link";
import FilterPicker from "@/components/FilterPicker";
import { ROUND_COUNT, ROUND_SECONDS } from "@/lib/config";
import { RESULT_TIERS, TIER_LABELS, TIER_POINTS, MAX_SPEED_BONUS } from "@/lib/scoring";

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
          answer. The more obscure it is, and the faster you get it, the more it's worth. Land the
          single rarest answer to a question and that's a <strong>Day One</strong>.
        </p>
      </section>

      <section className="tier-legend">
        {RESULT_TIERS.map((tier) => (
          <div key={tier} className={`tier-chip tier-${tier}`}>
            <strong>{TIER_LABELS[tier]}</strong>
            <span>{TIER_POINTS[tier]} pts</span>
          </div>
        ))}
      </section>
      <p className="speed-note">
        + up to {MAX_SPEED_BONUS} speed bonus points for answering fast
      </p>

      <Link href="/daily" className="daily-banner">
        <span>
          <strong>Daily challenge</strong>
          <span className="muted"> · one question, the same for everyone today. Share your result.</span>
        </span>
        <span className="daily-banner-go">Play →</span>
      </Link>

      <FilterPicker />
    </div>
  );
}
