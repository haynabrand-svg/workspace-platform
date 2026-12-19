import { backendFetch } from "@/lib/backend";

type Context = { params: Promise<{ path: string[] }> };

async function proxy(request: Request, context: Context) {
  try {
    const { path } = await context.params;
    const suffix = path.join("/");
    const url = new URL(request.url);
    const target = `/api/v1/study/${suffix}/${url.search}`;
    const response = await backendFetch(target, {
      method: request.method,
      headers: request.headers,
      body: ["GET", "HEAD"].includes(request.method) ? undefined : await request.text(),
      cache: "no-store",
    });
    return new Response(await response.text(), { status: response.status, headers: { "content-type": response.headers.get("content-type") || "application/json" } });
  } catch {
    return Response.json({ detail: "The School Life service is currently unavailable." }, { status: 503 });
  }
}

export const GET = proxy;
export const POST = proxy;
export const PATCH = proxy;
export const PUT = proxy;
export const DELETE = proxy;
