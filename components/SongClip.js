"use client";

import { useEffect, useRef, useState } from "react";

/*
Plays a 30-second Deezer preview of the answer on the reveal screen.
`query` is what to look up (a song, album or artist); `artist` narrows it.
Shows nothing if Deezer has no clip.
*/
export default function SongClip({ query, artist }) {
  const [clip, setClip] = useState(null);
  const audioRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams({ q: query });
    if (artist) params.set("artist", artist);
    fetch(`/api/preview?${params}`)
      .then((response) => (response.ok ? response.json() : null))
      .then((body) => !cancelled && body?.preview && setClip(body))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [query, artist]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = 0.6;
    audio.play().catch(() => {}); // the browser may block autoplay; the controls still work
  }, [clip]);

  if (!clip) return null;
  return (
    <div className="song-clip">
      {clip.cover && <img src={clip.cover} alt="" width={56} height={56} />}
      <div className="song-clip-body">
        <p className="song-clip-title">
          <strong>{clip.title}</strong> · {clip.artist}
        </p>
        <audio ref={audioRef} src={clip.preview} controls preload="auto" />
      </div>
    </div>
  );
}
