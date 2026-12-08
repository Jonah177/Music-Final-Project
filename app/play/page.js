import Link from "next/link";
import Game from "@/components/Game";
import { getMatchingPrompts, parseFilters } from "@/lib/filters";

export default async function PlayPage({ searchParams }) {
  const filters = parseFilters(await searchParams);

  if (getMatchingPrompts(filters).length === 0) {
    return (
      <div className="panel center">
        <h2>No questions match</h2>
        <p>Those filters rule out every question. Head back and loosen them up.</p>
        <Link href="/" className="btn">
          Change filters
        </Link>
      </div>
    );
  }

  return <Game filters={filters} />;
}
