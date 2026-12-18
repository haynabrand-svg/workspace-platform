import { backendFetch } from "@/lib/backend";

type Context = { params: Promise<{ id: string; ideaId: string }> };

async function forward(request: Request, context: Context, action = "") {
  try {
    const { id, ideaId } = await context.params;
    const response = await backendFetch(`/api/v1/workspaces/${id}/ideas/${ideaId}/${action}`, {
      method: request.method,
      ...(request.method !== "GET" && request.method !== "DELETE"
        ? { headers: { "content-type": "application/json" }, body: JSON.stringify(await request.json()) }
        : {}),
    });
    return new Response(response.status === 204 ? null : await response.text(), {
      status: response.status, headers: { "content-type": "application/json" },
    });
  } catch {
    return Response.json({ detail: "The Ideas service is currently unavailable." }, { status: 503 });
  }
}

export async function PATCH(request: Request, context: Context) { return forward(request, context); }
export async function DELETE(request: Request, context: Context) { return forward(request, context); }
export async function POST(request: Request, context: Context) {
  const url = new URL(request.url);
  const action = url.searchParams.get("action");
  if (!["decide", "convert", "comments"].includes(action || "")) {
    return Response.json({ detail: "Unknown idea action." }, { status: 400 });
  }
  return forward(request, context, `${action}/`);
}
export async function GET(request: Request, context: Context) {
  const url = new URL(request.url);
  if (url.searchParams.get("action") !== "comments") {
    return Response.json({ detail: "Unknown idea action." }, { status: 400 });
  }
  return forward(request, context, "comments/");
}
