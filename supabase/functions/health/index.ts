// Health check. It only says whether Safe Haven keys are present.
// It reveals no secret value. JWT checking is off for this function
// in supabase/config.toml for that reason.

import { handleOptions, json, requireMethod } from "../_shared/http.ts";
import { isSafeHavenConfigured } from "../_shared/safeHaven.ts";

Deno.serve((req: Request) => {
  const options = handleOptions(req);
  if (options) return options;

  const wrongMethod = requireMethod(req, "GET");
  if (wrongMethod) return wrongMethod;

  return json({ ok: true, providerConfigured: isSafeHavenConfigured() });
});
