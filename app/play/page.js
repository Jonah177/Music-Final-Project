import Link from "next/link";
import Game from "@/components/Game";
import { GENRES } from "@/data/prompts";

export default async function PlayPage({ searchParams }) {
  const params = await searchParams;
  let genreList = [];
  if (params.genres) {
    genreList = params.genres.split(",");
  }

  const validIds = GENRES.map((genre) => genre.id);
  const genreIds = genreList.filter((id) => validIds.includes(id));

  if (genreIds.length === 0) {
    return (
      <div className="panel center">
        <h2>No genres picked</h2>
        <p>Head back and choose at least one genre.</p>
        <Link href="/" className="btn">
          Pick genres
        </Link>
      </div>
    );
  }

  return <Game genreIds={genreIds} />;
}
