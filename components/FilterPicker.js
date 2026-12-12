"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { GENRES, ERAS } from "@/data/prompts";
import { ROUND_COUNT } from "@/lib/config";
import { EMPTY_FILTERS, MODES, filtersToQuery, getMatchingPrompts, isDefaultFilters } from "@/lib/filters";
import { loadFilters, saveFilters } from "@/lib/storage";

// One group of on/off chips. Picked ones are played; the rest are left out.
function ChipGroup({ title, items, pickedIds, onToggle }) {
  return (
    <div className="filter-group">
      <h3>{title}</h3>
      <div className="chip-grid">
        {items.map((item) => {
          const picked = pickedIds.includes(item.id);
          return (
            <button
              key={item.id}
              type="button"
              className={`filter-chip is-${picked ? "in" : "off"}`}
              onClick={() => onToggle(item.id)}
              aria-pressed={picked}
            >
              <span className="chip-icon" aria-hidden="true">
                {picked ? "✓" : ""}
              </span>
              {item.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function FilterPicker() {
  const [filters, setFilters] = useState(EMPTY_FILTERS);

  // Restore the last selection after the page loads (localStorage only exists in the browser).
  useEffect(() => {
    setFilters(loadFilters());
  }, []);

  function update(next) {
    setFilters(next);
    saveFilters(next);
  }

  function toggle(key) {
    return (id) => {
      const picked = filters[key].includes(id) ? filters[key].filter((other) => other !== id) : [...filters[key], id];
      update({ ...filters, [key]: picked });
    };
  }

  const matching = getMatchingPrompts(filters);
  const matchCount = matching.length;
  const roundCount = Math.min(ROUND_COUNT, matchCount);
  // "Clear filters" clears genres and eras but keeps the mode.
  const isDefault = isDefaultFilters({ ...filters, mode: "normal" });

  // Just the game length: how many questions match stays behind the scenes.
  let countMessage = `Games are ${roundCount} rounds.`;
  if (matchCount === 0) {
    countMessage = "No questions match these filters. Loosen them up a bit.";
  } else if (roundCount === 1) {
    countMessage = "This game will be 1 round.";
  }

  return (
    <section className="panel">
      <h2>Tune your game</h2>

      <div className="filter-group">
        <h3>Mode</h3>
        <div className="mode-toggle" role="radiogroup" aria-label="Mode">
          {MODES.map((mode) => (
            <button
              key={mode.id}
              type="button"
              role="radio"
              aria-checked={filters.mode === mode.id}
              className={`mode-option${filters.mode === mode.id ? " is-active" : ""} mode-${mode.id}`}
              onClick={() => update({ ...filters, mode: mode.id })}
            >
              <strong>{mode.label}</strong>
              <span>{mode.hint ?? "The full question pool"}</span>
            </button>
          ))}
        </div>
      </div>

      <p className="muted filter-help">
        Pick the genres and eras you want; the rest are left out. Pick none to play them all.
      </p>

      <ChipGroup
        title="Genres"
        items={GENRES}
        pickedIds={filters.genres}
        onToggle={toggle("genres")}
      />
      <ChipGroup
        title="Eras"
        items={ERAS}
        pickedIds={filters.eras}
        onToggle={toggle("eras")}
      />

      <p className="match-count" aria-live="polite">
        {countMessage}
      </p>

      <div className="actions">
        <button
          type="button"
          className="btn ghost"
          onClick={() => update({ ...EMPTY_FILTERS, mode: filters.mode })}
          disabled={isDefault}
        >
          Clear filters
        </button>
        {matchCount > 0 ? (
          <Link href={`/play?${filtersToQuery(filters)}`} className="btn">
            Start →
          </Link>
        ) : (
          <span className="btn disabled" aria-disabled="true">
            Start →
          </span>
        )}
      </div>
    </section>
  );
}
