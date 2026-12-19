import { backendFetch } from "@/lib/backend";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const query = new URLSearchParams();
    const q = searchParams.get("q");
    const type = searchParams.get("type");
    if (q) query.set("q", q);
    if (type) query.set("type", type);
    const response = await backendFetch(`/api/v1/search/?${query.toString()}`);
    return new Response(await response.text(), {
      status: response.status,
      headers: { "content-type": "application/json" },
    });
  } catch {
    return Response.json({ detail: "Search is currently unavailable." }, { status: 503 });
  }
}
