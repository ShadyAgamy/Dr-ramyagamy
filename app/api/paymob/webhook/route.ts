import { readWebhookResult } from "@/lib/paymob";

/**
 * POST /api/paymob/webhook (Paymob's "processed callback")
 *
 * Paymob's server calls this after every payment attempt, even if the patient
 * closed the page. We check the HMAC signature, then log the result. The logs
 * show up in Netlify → Logs → Functions. Later, this is where we'd save the
 * payment to a database or notify the clinic.
 *
 * Paymob only needs a 200 answer. It can't reach localhost, so this only runs
 * on the live site.
 */
export const POST = async (request: Request) => {
  const body = await request.json().catch(() => ({}));
  // Paymob puts the signature in the URL (?hmac=...); some versions put it in the body.
  const hmac = new URL(request.url).searchParams.get("hmac") ?? body.hmac ?? null;

  if (body.type !== "TRANSACTION") return new Response("ignored", { status: 200 });

  const result = readWebhookResult(body, hmac);
  if (!result.verified) {
    console.warn("Paymob webhook: invalid HMAC, ignored");
    return new Response("invalid hmac", { status: 401 });
  }

  console.log("Paymob payment", {
    transactionId: result.transactionId,
    success: result.success,
    pending: result.pending,
    amountEgp: result.amountCents ? result.amountCents / 100 : undefined,
  });
  return new Response("ok", { status: 200 });
};
