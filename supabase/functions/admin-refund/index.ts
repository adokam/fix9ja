// Admin refund sender for one job.
// It checks a pending refund ledger row exists first.
// Until Safe Haven is connected it returns a plain pending result.
// It never marks the ledger row paid on its own.

import {
  handleOptions,
  isUuid,
  json,
  readJsonBody,
  requireMethod,
} from "../_shared/http.ts";
import { getServiceClient, getUser, isAdmin } from "../_shared/supabase.ts";
import { ProviderPendingError, refund } from "../_shared/safeHaven.ts";

Deno.serve(async (req: Request) => {
  const options = handleOptions(req);
  if (options) return options;

  const wrongMethod = requireMethod(req, "POST");
  if (wrongMethod) return wrongMethod;

  const user = await getUser(req);
  if (!user) {
    return json({ ok: false, message: "Please sign in first." }, 401);
  }

  const service = getServiceClient();
  if (!(await isAdmin(service, user.id))) {
    return json({ ok: false, message: "Admin only." }, 403);
  }

  const body = await readJsonBody(req);
  const jobId = body?.jobId;
  if (!isUuid(jobId)) {
    return json({ ok: false, message: "Job details are missing." }, 400);
  }

  // Ledger values come from the wallet migration.
  // Refund rows use type refund with status pending until sent.
  const { data: ledger, error: ledgerError } = await service
    .from("wallet_ledger")
    .select("id, user_id, amount, status")
    .eq("job_id", jobId)
    .eq("type", "refund")
    .eq("status", "pending")
    .maybeSingle();

  if (ledgerError) {
    return json(
      { ok: false, message: "Refund could not start. Please try again." },
      500,
    );
  }
  if (!ledger) {
    return json(
      { ok: false, message: "No pending refund was found for this job." },
      404,
    );
  }

  try {
    const result = await refund({
      jobId,
      amount: ledger.amount,
      homeownerId: ledger.user_id,
    });
    // Later step: mark the ledger row completed only after Safe Haven
    // confirms the refund. That write is not built yet on purpose.
    return json({ ok: true, reference: result.reference });
  } catch (err) {
    if (err instanceof ProviderPendingError) {
      return json(
        { ok: false, providerPending: true, message: err.message },
        503,
      );
    }
    return json(
      {
        ok: false,
        message: "Refund could not start. No money was moved.",
      },
      500,
    );
  }
});
