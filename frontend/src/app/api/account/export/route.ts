import { backendFetch } from "@/lib/backend";

export async function POST(request: Request) {
  try {
    const payload = await request.json();
    const response = await backendFetch("/api/v1/auth/export/", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });

    const headers = new Headers();
    for (const name of ["content-type", "content-disposition", "cache-control", "pragma", "x-content-type-options"]) {
      const value = response.headers.get(name);
      if (value) headers.set(name, value);
    }
    return new Response(response.body, { status: response.status, headers });
  } catch {
    return Response.json({ detail: "Le service d'export est momentanément indisponible." }, { status: 503 });
  }
}
