// Safe Haven adapter for Fix9ja money flow.
// Safe Haven is the first provider. Bank78 MFB is the backup plan.
// There are no API keys yet. Nothing here fakes success.
// Every money call below fails plainly until the real Safe Haven API
// mapping is written from Safe Haven docs with live keys in place.
// Secrets live in Supabase Edge Function secrets only. Never in code.

export class ProviderPendingError extends Error {
  code = "provider_pending";
  constructor(message: string) {
    super(message);
    this.name = "ProviderPendingError";
  }
}

const PENDING_MESSAGE =
  "Payment is not open yet. We are still connecting Safe Haven. " +
  "No money was taken. Please try again later.";

const NOT_BUILT_MESSAGE =
  "Safe Haven keys are set but the Safe Haven connection is not built " +
  "yet. No money was moved. Please try again later.";

// Presence check only. Values are never returned or logged.
export function isSafeHavenConfigured(): boolean {
  return Boolean(
    Deno.env.get("SAFE_HAVEN_API_KEY") &&
      Deno.env.get("SAFE_HAVEN_SECRET") &&
      Deno.env.get("SAFE_HAVEN_BASE_URL"),
  );
}

function throwPending(): never {
  if (!isSafeHavenConfigured()) {
    throw new ProviderPendingError(PENDING_MESSAGE);
  }
  // Keys exist but the real API calls are not written yet.
  // Write them from Safe Haven docs before live money. Do not guess.
  throw new ProviderPendingError(NOT_BUILT_MESSAGE);
}

export interface EscrowPaymentInput {
  jobId: string;
  amountDue: number;
  homeownerId: string;
}

// Later: create a Safe Haven payment for one escrow job.
// It must return a payment link or account details for the homeowner.
// It must never mark the escrow paid. Only the webhook does that.
export async function createEscrowPayment(
  _input: EscrowPaymentInput,
): Promise<{ paymentUrl: string; reference: string }> {
  throwPending();
}

export interface PayoutInput {
  jobId: string;
  amount: number;
  bankCode: string;
  accountNumber: string;
  accountName: string | null;
}

// Later: send a released payout to the artisan bank account.
// The ledger payout row stays pending until Safe Haven confirms.
export async function payout(
  _input: PayoutInput,
): Promise<{ reference: string }> {
  throwPending();
}

export interface RefundInput {
  jobId: string;
  amount: number;
  homeownerId: string;
}

// Later: refund escrow money back to the homeowner after a decision.
// The ledger refund row stays pending until Safe Haven confirms.
export async function refund(
  _input: RefundInput,
): Promise<{ reference: string }> {
  throwPending();
}

// Later: check the account name for a bank code plus account number.
// This must never set verified true on its own. Saving plus checking
// the returned name is a separate step.
export async function nameEnquiry(
  _bankCode: string,
  _accountNumber: string,
): Promise<{ accountName: string }> {
  throwPending();
}

// Constant time text compare so timing leaks nothing useful.
export function timingSafeEqual(a: string, b: string): boolean {
  const enc = new TextEncoder();
  const left = enc.encode(a);
  const right = enc.encode(b);
  if (left.length !== right.length) return false;
  let diff = 0;
  for (let i = 0; i < left.length; i++) {
    diff |= left[i] ^ right[i];
  }
  return diff === 0;
}

// Placeholder webhook check. It fails closed.
// It returns false when the secret is missing or the header is missing.
// The shape below is HMAC SHA256 hex over the raw body.
// IMPORTANT: confirm the exact Safe Haven header name plus signing
// scheme from Safe Haven docs before live money. Do not go live on
// this placeholder shape alone.
export async function verifyWebhookSignature(
  rawBody: string,
  signatureHeader: string | null,
): Promise<boolean> {
  const secret = Deno.env.get("SAFE_HAVEN_SECRET");
  if (!secret || !signatureHeader) return false;

  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    enc.encode(rawBody),
  );
  const expected = Array.from(new Uint8Array(signature))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");

  return timingSafeEqual(expected, signatureHeader.trim().toLowerCase());
}
