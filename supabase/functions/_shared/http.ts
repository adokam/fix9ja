// Small HTTP helpers shared by every Fix9ja Edge Function.

export const corsHeaders: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-cron-secret",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

export function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

export function handleOptions(req: Request): Response | null {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  return null;
}

// Returns a 405 response when the method is wrong. Returns null when fine.
export function requireMethod(req: Request, method: string): Response | null {
  if (req.method !== method) {
    return json({ ok: false, message: "Method not allowed." }, 405);
  }
  return null;
}

// Reads a JSON body. Returns null when the body is not valid JSON.
export async function readJsonBody(
  req: Request,
): Promise<Record<string, unknown> | null> {
  try {
    const data = await req.json();
    if (data === null || typeof data !== "object" || Array.isArray(data)) {
      return null;
    }
    return data as Record<string, unknown>;
  } catch {
    return null;
  }
}

export function isUuid(value: unknown): value is string {
  return typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      value,
    );
}
