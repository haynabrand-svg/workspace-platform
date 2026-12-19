import { backendFetch } from "@/lib/backend";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const query = new URLSearchParams();
    for (const key of ["folder", "project", "box"]) {
      const value = searchParams.get(key);
      if (value) query.set(key, value);
    }
    const suffix = query.size ? `?${query.toString()}` : "";
    const response = await backendFetch(`/api/v1/files/${suffix}`);
    return new Response(await response.text(), { status: response.status, headers: { "content-type": "application/json" } });
  } catch {
    return Response.json({ detail: "The Files service is currently unavailable." }, { status: 503 });
  }
}

export async function POST(request: Request) {
  try {
    const form = await request.formData();
    const response = await backendFetch("/api/v1/files/", { method: "POST", body: form });
    return new Response(await response.text(), { status: response.status, headers: { "content-type": "application/json" } });
  } catch {
    return Response.json({ detail: "The Files service is currently unavailable." }, { status: 503 });
  }
}
