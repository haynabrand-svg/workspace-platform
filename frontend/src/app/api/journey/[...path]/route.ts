import { backendFetch } from "@/lib/backend";

type Context = { params: Promise<{ path: string[] }> };

async function forward(request: Request, context: Context, method: string) {
  try {
    const { path } = await context.params;
    const incoming = new URL(request.url);
    const suffix = incoming.search;
    const contentType = request.headers.get("content-type") || "";
    let body: BodyInit | undefined;
    const headers = new Headers();

    if (!["GET", "HEAD"].includes(method)) {
      if (contentType.toLowerCase().includes("multipart/form-data")) {
        // Rebuild FormData so fetch can generate a fresh multipart boundary.
        body = await request.formData();
      } else {
        body = await request.arrayBuffer();
        if (contentType) headers.set("content-type", contentType);
      }
    }

    const response = await backendFetch(
      "/api/v1/journey/" + path.join("/") + "/" + suffix,
      { method, headers, body },
    );

    const responseHeaders = new Headers();
    for (const name of [
      "content-type",
      "content-disposition",
      "cache-control",
      "x-content-type-options",
    ]) {
      const value = response.headers.get(name);
      if (value) responseHeaders.set(name, value);
    }
    if (!responseHeaders.has("content-type")) {
      responseHeaders.set("content-type", "application/json");
    }

    const responseBody =
      method === "HEAD" || [204, 205, 304].includes(response.status)
        ? null
        : await response.arrayBuffer();

    return new Response(responseBody, {
      status: response.status,
      headers: responseHeaders,
    });
  } catch {
    return Response.json(
      { detail: "The Student Journey service is currently unavailable." },
      { status: 503 },
    );
  }
}

export async function GET(request: Request, context: Context) {
  return forward(request, context, "GET");
}
export async function POST(request: Request, context: Context) {
  return forward(request, context, "POST");
}
export async function PATCH(request: Request, context: Context) {
  return forward(request, context, "PATCH");
}
export async function PUT(request: Request, context: Context) {
  return forward(request, context, "PUT");
}
export async function DELETE(request: Request, context: Context) {
  return forward(request, context, "DELETE");
}
