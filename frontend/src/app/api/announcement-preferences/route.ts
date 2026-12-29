import { backendFetch } from "@/lib/backend";

export async function GET() {
  try {
    const response = await backendFetch("/api/v1/announcements/preferences/");
    return new Response(await response.text(), { status: response.status, headers: { "content-type": "application/json" } });
  } catch {
    return Response.json({ detail: "The preferences service is currently unavailable." }, { status: 503 });
  }
}

export async function PUT(request: Request) {
  try {
    const payload = await request.json();
    const response = await backendFetch("/api/v1/announcements/preferences/", {
      method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify(payload),
    });
    return new Response(await response.text(), { status: response.status, headers: { "content-type": "application/json" } });
  } catch {
    return Response.json({ detail: "The preferences service is currently unavailable." }, { status: 503 });
  }
}

export async function POST() {
  try {
    const response = await backendFetch("/api/v1/announcements/preferences/request-verification/", {
      method: "POST",
    });
    return new Response(await response.text(), { status: response.status, headers: { "content-type": "application/json" } });
  } catch {
    return Response.json({ detail: "The verification service is currently unavailable." }, { status: 503 });
  }
}
