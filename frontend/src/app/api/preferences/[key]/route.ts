import { backendFetch } from "@/lib/backend";

type RouteContext = { params: Promise<{ key: string }> };

export async function GET(_request: Request, context: RouteContext) {
  try {
    const { key } = await context.params;
    const response = await backendFetch(`/api/v1/preferences/${encodeURIComponent(key)}/`);
    return new Response(await response.text(), {
      status: response.status,
      headers: { "content-type": "application/json" },
    });
  } catch {
    return Response.json({ detail: "Preference sync is currently unavailable." }, { status: 503 });
  }
}

export async function PUT(request: Request, context: RouteContext) {
  try {
    const { key } = await context.params;
    const payload = await request.json();
    const response = await backendFetch(`/api/v1/preferences/${encodeURIComponent(key)}/`, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
    return new Response(await response.text(), {
      status: response.status,
      headers: { "content-type": "application/json" },
    });
  } catch {
    return Response.json({ detail: "Preference sync is currently unavailable." }, { status: 503 });
  }
}
