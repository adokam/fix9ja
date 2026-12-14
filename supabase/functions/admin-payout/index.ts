// Admin payout sender for one job.
// It checks a pending payout ledger row exists first.
// It checks the artisan payout account exists next.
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
import { payout, ProviderPendingError } from "../_shared/safeHaven.ts";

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
  // Payout rows use type payout with status pending until sent.
  const { data: ledger, error: ledgerError } = await service
    .from("wallet_ledger")
    .select("id, user_id, amount, status")
    .eq("job_id", jobId)
    .eq("type", "payout")
    .eq("status", "pending")
    .maybeSingle();

  if (ledgerError) {
    return json(
      { ok: false, message: "Payout could not start. Please try again." },
      500,
    );
  }
  if (!ledger) {
    return json(
      { ok: false, message: "No pending payout was found for this job." },
      404,
    );
  }

  const { data: account, error: accountError } = await service
    .from("payout_accounts")
    .select("bank_code, account_number, account_name")
    .eq("user_id", ledger.user_id)
    .maybeSingle();

  if (accountError) {
    return json(
      { ok: false, message: "Payout could not start. Please try again." },
      500,
    );
  }
  if (!account || !account.account_number || !account.bank_code) {
    return json(
      {
        ok: false,
        message: "Artisan payout account details are not saved yet.",
      },
      409,
    );
  }

  try {
    const result = await payout({
      jobId,
      amount: ledger.amount,
      bankCode: account.bank_code,
      accountNumber: account.account_number,
      accountName: account.account_name ?? null,
    });
    // Later step: mark the ledger row completed only after Safe Haven
    // confirms the transfer. That write is not built yet on purpose.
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
        message: "Payout could not start. No money was moved.",
      },
      500,
    );
  }
});
