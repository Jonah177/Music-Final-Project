"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { GENRES, ERAS } from "@/data/prompts";
import { ROUND_COUNT } from "@/lib/config";
import { EMPTY_FILTERS, filtersToQuery, getMatchingPrompts } from "@/lib/filters";
import { loadFilters, saveFilters } from "@/lib/storage";

const STATE_ICONS = { off: "", in: "✓", out: "✕" };
const STATE_HINTS = { off: "", in: "Included", out: "Excluded" };

// One group of tri-state chips: off → include → exclude → off.
function ChipGroup({ title, items, includeIds, excludeIds, onCycle }) {
  return (
    <div className="filter-group">
      <h3>{title}</h3>
      <div className="chip-grid">
        {items.map((item) => {
          let state = "off";
          if (includeIds.includes(item.id)) state = "in";
          if (excludeIds.includes(item.id)) state = "out";

          return (
            <button
              key={item.id}
              type="button"
              className={`filter-chip is-${state}`}
              onClick={() => onCycle(item.id, state)}
              aria-label={`${item.label}${state === "off" ? "" : `, ${STATE_HINTS[state]}`}`}
            >
              <span className="chip-icon" aria-hidden="true">
                {STATE_ICONS[state]}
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

  function cycle(includeKey, excludeKey) {
    return (id, state) => {
      const include = filters[includeKey].filter((other) => other !== id);
      const exclude = filters[excludeKey].filter((other) => other !== id);
      if (state === "off") include.push(id);
      if (state === "in") exclude.push(id);
      update({ ...filters, [includeKey]: include, [excludeKey]: exclude });
    };
  }

  const matchCount = getMatchingPrompts(filters).length;
  const roundCount = Math.min(ROUND_COUNT, matchCount);
  const isDefault = Object.values(filters).every((ids) => ids.length === 0);

  let countMessage = `${matchCount} questions match. Games are ${ROUND_COUNT} rounds.`;
  if (matchCount === 0) {
    countMessage = "No questions match these filters. Loosen them up a bit.";
  } else if (matchCount < ROUND_COUNT) {
    countMessage = `Only ${matchCount} question${matchCount === 1 ? "" : "s"} match, so this game will be ${roundCount} round${roundCount === 1 ? "" : "s"}.`;
  }

  return (
    <section className="panel">
      <h2>Tune your game</h2>
      <p className="muted filter-help">
        Tap once to <strong className="txt-in">include only</strong> those, tap again to{" "}
        <strong className="txt-out">exclude</strong>. Leave everything blank to play it all.
      </p>

      <ChipGroup
        title="Genres"
        items={GENRES}
        includeIds={filters.genres}
        excludeIds={filters.notGenres}
        onCycle={cycle("genres", "notGenres")}
      />
      <ChipGroup
        title="Eras"
        items={ERAS}
        includeIds={filters.eras}
        excludeIds={filters.notEras}
        onCycle={cycle("eras", "notEras")}
      />

      <p className="match-count" aria-live="polite">
        {countMessage}
      </p>

      <div className="actions">
        <button
          type="button"
          className="btn ghost"
          onClick={() => update(EMPTY_FILTERS)}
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
