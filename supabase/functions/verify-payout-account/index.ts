// Bank account name check for payout details.
// Signed in user only. It validates the account number shape first.
// Until Safe Haven is connected it returns a plain pending result.
// It never sets verified true. That stays a separate checked step.

import {
  handleOptions,
  json,
  readJsonBody,
  requireMethod,
} from "../_shared/http.ts";
import { getUser } from "../_shared/supabase.ts";
import { nameEnquiry, ProviderPendingError } from "../_shared/safeHaven.ts";

Deno.serve(async (req: Request) => {
  const options = handleOptions(req);
  if (options) return options;

  const wrongMethod = requireMethod(req, "POST");
  if (wrongMethod) return wrongMethod;

  const user = await getUser(req);
  if (!user) {
    return json({ ok: false, message: "Please sign in first." }, 401);
  }

  const body = await readJsonBody(req);
  const bankCode = body?.bankCode;
  const accountNumber = body?.accountNumber;

  if (typeof bankCode !== "string" || bankCode.trim().length === 0) {
    return json({ ok: false, message: "Bank details are missing." }, 400);
  }
  if (
    typeof accountNumber !== "string" ||
    !/^[0-9]{10}$/.test(accountNumber.trim())
  ) {
    return json(
      { ok: false, message: "Account number must be 10 digits." },
      400,
    );
  }

  try {
    const result = await nameEnquiry(
      bankCode.trim(),
      accountNumber.trim(),
    );
    return json({ ok: true, accountName: result.accountName });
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
        message: "Account check could not run. Please try again later.",
      },
      500,
    );
  }
});
