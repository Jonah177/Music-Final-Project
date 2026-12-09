import { ERAS } from "@/data/prompts";
import { findPrompt } from "@/lib/generic";
import { checkAnswerOnDeezer } from "@/lib/deezer";

// GET /api/check-answer?prompt=<prompt id>&answer=<what the player typed>[&eras=90s,00s]
export async function GET(request) {
  const params = request.nextUrl.searchParams;
  const prompt = findPrompt(params.get("prompt"));
  const answer = (params.get("answer") ?? "").slice(0, 120);
  const validEras = ERAS.map((era) => era.id);
  const eras = (params.get("eras") ?? "").split(",").filter((id) => validEras.includes(id));

  if (!prompt || answer.trim() === "") {
    return Response.json({ found: false, error: "bad request" }, { status: 400 });
  }

  try {
    return Response.json(await checkAnswerOnDeezer(prompt, answer, eras.length > 0 ? eras : null));
  } catch (error) {
    console.error("Deezer check failed:", error.message);
    return Response.json({ found: false, error: "unavailable" }, { status: 502 });
  }
}
