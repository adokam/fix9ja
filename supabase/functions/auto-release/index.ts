// Auto release for jobs past the 48 hour check window.
// JWT checking is off for this function in supabase/config.toml.
// The x-cron-secret header guards it instead. It fails closed.
// A missing CRON_SECRET secret means every call is refused.

import { json, requireMethod } from "../_shared/http.ts";
import { getServiceClient } from "../_shared/supabase.ts";
import { timingSafeEqual } from "../_shared/safeHaven.ts";

Deno.serve(async (req: Request) => {
  const wrongMethod = requireMethod(req, "POST");
  if (wrongMethod) return wrongMethod;

  const expected = Deno.env.get("CRON_SECRET");
  const provided = req.headers.get("x-cron-secret");

  if (!expected || !provided || !timingSafeEqual(expected, provided)) {
    return json({ ok: false, message: "Not allowed." }, 401);
  }

  const service = getServiceClient();

  // Guard note from the wallet migration: the function raises only
  // when auth.uid() is present plus the caller is not admin.
  // A service role call has no user id, so that check passes.
  // One open point: the migration grants execute to authenticated
  // only. If this call ever returns permission denied, add a grant
  // for service_role in a new migration. Do not edit the old one.
  const { data, error } = await service.rpc("auto_release_expired_jobs");

  if (error) {
    console.error("auto_release_expired_jobs failed for one cron call");
    return json(
      { ok: false, message: "Auto release could not run." },
      500,
    );
  }

  return json({ ok: true, released: data ?? 0 });
});
