"use client";

import { useState } from "react";
import Link from "next/link";
import { GENRES } from "@/data/prompts";

export default function GenrePicker() {
  const [selected, setSelected] = useState([]);

  function toggleGenre(id) {
    if (selected.includes(id)) {
      setSelected(selected.filter((genreId) => genreId !== id));
    } else {
      setSelected([...selected, id]);
    }
  }

  function selectAll() {
    setSelected(GENRES.map((genre) => genre.id));
  }

  return (
    <section className="panel">
      <h2>Pick your genres</h2>
      <p className="muted">Choose one or more genres. Prompts are pulled from these.</p>

      <div className="genre-grid">
        {GENRES.map((genre) => {
          const isOn = selected.includes(genre.id);
          let className = "genre-btn";
          if (isOn) {
            className = "genre-btn is-on";
          }

          return (
            <button
              key={genre.id}
              type="button"
              className={className}
              aria-pressed={isOn}
              onClick={() => toggleGenre(genre.id)}
            >
              {genre.label}
            </button>
          );
        })}
      </div>

      <div className="actions">
        <button type="button" className="btn ghost" onClick={selectAll}>
          Select all
        </button>
        {selected.length > 0 && (
          <Link href={`/play?genres=${selected.join(",")}`} className="btn">
            Start →
          </Link>
        )}
        {selected.length === 0 && <span className="btn disabled">Start →</span>}
      </div>
    </section>
  );
}
