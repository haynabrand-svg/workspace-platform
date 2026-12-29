import { backendFetch } from "@/lib/backend";

export async function DELETE(_request: Request, context: { params: Promise<{ provider: string }> }) {
  try {
    const { provider } = await context.params;
    const response = await backendFetch(`/api/v1/ai/providers/${encodeURIComponent(provider)}/`, { method: "DELETE" });
    return new Response(await response.text(), { status: response.status, headers: { "content-type": "application/json" } });
  } catch {
    return Response.json({ detail: "AI provider settings are currently unavailable." }, { status: 503 });
  }
}
