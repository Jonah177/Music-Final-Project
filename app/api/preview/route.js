import { findPreview } from "@/lib/deezer";

// GET /api/preview?q=<what to look for>[&artist=<whose song it should be>]
// → { preview, title, artist, cover } for a 30-second Deezer clip, or { preview: null }.
export async function GET(request) {
  const params = request.nextUrl.searchParams;
  const query = (params.get("q") ?? "").slice(0, 160).trim();
  const artist = (params.get("artist") ?? "").slice(0, 80).trim();
  if (!query) return Response.json({ preview: null }, { status: 400 });

  try {
    return Response.json((await findPreview(query, artist)) ?? { preview: null });
  } catch {
    return Response.json({ preview: null }, { status: 502 });
  }
}
