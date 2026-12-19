import { backendFetch } from "@/lib/backend";

type RouteContext = { params: Promise<{ id: string }> };

async function proxy(request: Request, context: RouteContext, method: "GET" | "POST") {
  try {
    const { id } = await context.params;
    const response = await backendFetch(`/api/v1/meetings/${encodeURIComponent(id)}/invitations/`, {
      method,
      ...(method === "POST" ? { headers: { "content-type": "application/json" }, body: "{}" } : {}),
    });
    return new Response(await response.text(), {
      status: response.status,
      headers: { "content-type": "application/json" },
    });
  } catch {
    return Response.json({ detail: "The meeting invitation service is unavailable." }, { status: 503 });
  }
}

export async function GET(request: Request, context: RouteContext) {
  return proxy(request, context, "GET");
}

export async function POST(request: Request, context: RouteContext) {
  return proxy(request, context, "POST");
}
