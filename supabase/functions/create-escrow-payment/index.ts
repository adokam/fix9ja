// Starts an escrow payment for one accepted job.
// Signed in homeowner only. This function never marks escrow paid.
// Only the Safe Haven webhook marks escrow paid after real payment.
// Until Safe Haven is connected it returns a plain pending result.

import {
  handleOptions,
  isUuid,
  json,
  readJsonBody,
  requireMethod,
} from "../_shared/http.ts";
import { getServiceClient, getUser } from "../_shared/supabase.ts";
import {
  createEscrowPayment,
  isSafeHavenConfigured,
  ProviderPendingError,
} from "../_shared/safeHaven.ts";

Deno.serve(async (req: Request) => {
  const options = handleOptions(req);
  if (options) return options;

  const wrongMethod = requireMethod(req, "POST");
  if (wrongMethod) return wrongMethod;

  const user = await getUser(req);
  if (!user) {
    return json(
      { ok: false, message: "Please sign in first." },
      401,
    );
  }

  const body = await readJsonBody(req);
  const jobId = body?.jobId;
  if (!isUuid(jobId)) {
    return json({ ok: false, message: "Job details are missing." }, 400);
  }

  const service = getServiceClient();

  const { data: escrow, error: escrowError } = await service
    .from("escrow_payments")
    .select("job_id, homeowner_id, amount, status")
    .eq("job_id", jobId)
    .maybeSingle();

  if (escrowError) {
    return json(
      { ok: false, message: "Payment could not start. Please try again." },
      500,
    );
  }
  if (!escrow) {
    return json(
      { ok: false, message: "Escrow record was not found for this job." },
      404,
    );
  }
  if (escrow.homeowner_id !== user.id) {
    return json(
      { ok: false, message: "Only the homeowner on this job can pay." },
      403,
    );
  }
  if (escrow.status !== "awaiting_payment") {
    return json(
      {
        ok: false,
        message: "This job is not waiting for escrow payment.",
        status: escrow.status,
      },
      409,
    );
  }

  // Referral credit preview only. The real credit is consumed inside
  // record_escrow_payment when the webhook confirms payment.
  // Race note: two jobs paid at the same time could both preview the
  // same credit. The database function is the source of truth. A wrong
  // amount there rolls back safely with no money recorded.
  const { data: bonuses, error: bonusError } = await service
    .from("referral_bonuses")
    .select("amount")
    .eq("user_id", user.id)
    .eq("status", "unlocked");

  if (bonusError) {
    return json(
      { ok: false, message: "Payment could not start. Please try again." },
      500,
    );
  }

  const unlockedTotal = (bonuses ?? []).reduce(
    (sum: number, row: { amount: number }) => sum + (row.amount ?? 0),
    0,
  );
  const referralCreditPreview = Math.min(unlockedTotal, escrow.amount);
  const amountDue = escrow.amount - referralCreditPreview;

  if (!isSafeHavenConfigured()) {
    return json(
      {
        ok: false,
        providerPending: true,
        message:
          "Payment is not open yet. We are still connecting Safe Haven. " +
          "No money was taken. Please try again later.",
        amountDue,
        referralCreditPreview,
      },
      503,
    );
  }

  try {
    const payment = await createEscrowPayment({
      jobId,
      amountDue,
      homeownerId: user.id,
    });
    return json({
      ok: true,
      paymentUrl: payment.paymentUrl,
      reference: payment.reference,
      amountDue,
      referralCreditPreview,
    });
  } catch (err) {
    if (err instanceof ProviderPendingError) {
      return json(
        {
          ok: false,
          providerPending: true,
          message: err.message,
          amountDue,
          referralCreditPreview,
        },
        503,
      );
    }
    return json(
      {
        ok: false,
        message:
          "Payment could not start. No money was taken. Please try again later.",
      },
      500,
    );
  }
});
