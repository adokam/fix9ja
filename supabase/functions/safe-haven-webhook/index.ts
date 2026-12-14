// Safe Haven webhook. This is the only place escrow becomes paid.
// JWT checking is off for this function in supabase/config.toml.
// The signature check below guards it instead. It fails closed.
// No secret is set yet, so every live call fails closed for now.
// Never log secrets. Never log the full payload. Bank details may
// sit inside provider payloads later.

import { json, requireMethod } from "../_shared/http.ts";
import { getServiceClient } from "../_shared/supabase.ts";
import { verifyWebhookSignature } from "../_shared/safeHaven.ts";

// Placeholder header name. Confirm the exact Safe Haven header name
// plus signing scheme from Safe Haven docs before live money.
const SIGNATURE_HEADER = "x-safe-haven-signature";

function pickString(
  body: Record<string, unknown>,
  names: string[],
): string | null {
  for (const name of names) {
    const value = body[name];
    if (typeof value === "string" && value.trim().length > 0) {
      return value.trim();
    }
  }
  return null;
}

function pickAmount(body: Record<string, unknown>): number | null {
  const names = ["amount", "amountPaid", "amount_paid", "value"];
  for (const name of names) {
    const value = body[name];
    if (typeof value === "number" && Number.isInteger(value) && value >= 0) {
      return value;
    }
    if (typeof value === "string" && /^[0-9]+$/.test(value.trim())) {
      return Number(value.trim());
    }
  }
  return null;
}

Deno.serve(async (req: Request) => {
  const wrongMethod = requireMethod(req, "POST");
  if (wrongMethod) return wrongMethod;

  // Read the raw body first. Signature checks need exact bytes.
  const rawBody = await req.text();
  const signature = req.headers.get(SIGNATURE_HEADER);

  const valid = await verifyWebhookSignature(rawBody, signature);
  if (!valid) {
    return json({ ok: false, message: "Signature check failed." }, 401);
  }

  // Parse only after the signature passes.
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawBody);
  } catch {
    return json({ ok: false, message: "Body is not valid JSON." }, 400);
  }
  if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
    return json({ ok: false, message: "Body shape is not valid." }, 400);
  }

  // Providers often wrap the real record inside a data field.
  const outer = parsed as Record<string, unknown>;
  const inner = outer.data;
  const body: Record<string, unknown> =
    inner !== null && typeof inner === "object" && !Array.isArray(inner)
      ? { ...outer, ...(inner as Record<string, unknown>) }
      : outer;

  // Field names below are common shapes only. Confirm the exact Safe
  // Haven payload shape from Safe Haven docs before live money.
  const jobId = pickString(body, ["jobId", "job_id", "metadata_job_id"]);
  const reference = pickString(body, [
    "reference",
    "providerReference",
    "provider_reference",
    "transactionReference",
    "transaction_reference",
  ]);
  const amount = pickAmount(body);

  const uuidPattern =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (!jobId || !uuidPattern.test(jobId) || !reference || amount === null) {
    return json(
      { ok: false, message: "Payment details are missing or not valid." },
      400,
    );
  }

  const service = getServiceClient();

  // Idempotent by design. provider_reference is unique in the table.
  // record_escrow_payment also refuses a second record for one job.
  // A repeat webhook for the same reference is answered as duplicate.
  const { data: existing } = await service
    .from("escrow_payments")
    .select("job_id, status, provider_reference")
    .eq("provider_reference", reference)
    .maybeSingle();

  if (existing && existing.job_id === jobId) {
    return json({ ok: true, duplicate: true });
  }
  if (existing && existing.job_id !== jobId) {
    return json(
      { ok: false, message: "Payment reference belongs to another job." },
      400,
    );
  }

  const { error } = await service.rpc("record_escrow_payment", {
    p_job_id: jobId,
    p_provider_reference: reference,
    p_amount: amount,
  });

  if (error) {
    const text = String(error.message ?? "");
    if (text.includes("already recorded")) {
      return json({ ok: true, duplicate: true });
    }
    // Plain message only. No payload details in the reply or the log.
    console.error("record_escrow_payment failed for one webhook call");
    return json(
      { ok: false, message: "Payment could not be recorded." },
      400,
    );
  }

  return json({ ok: true });
});
