import { backendFetch } from "@/lib/backend";

export async function POST(request: Request) {
  try {
    const response = await backendFetch("/api/v1/ai/providers/verify/", {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(await request.json()),
    });
    return new Response(await response.text(), { status: response.status, headers: { "content-type": "application/json" } });
  } catch {
    return Response.json({ detail: "The AI provider could not be reached." }, { status: 503 });
  }
}
