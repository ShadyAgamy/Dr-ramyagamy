import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Paymob payments (Intention API + Unified Checkout).
 *
 * The flow: our server asks Paymob to create a payment "intention" for a fixed
 * amount, Paymob answers with a client secret, and we send the patient to
 * Paymob's checkout page with it. Card details are entered on Paymob's page only.
 *
 * Keys come from .env.local (test keys locally, live keys on Netlify).
 * Only import this from server code (Route Handlers). The secret key has no
 * NEXT_PUBLIC_ prefix, so Next.js never sends it to the browser.
 */

const INTENTION_URL = "https://accept.paymob.com/v1/intention/";
const CHECKOUT_URL = "https://eg.checkout.paymob.com/";

/** Reads a required env variable, with a clear error if it's missing. */
const requireEnv = (name: string) => {
  const value = process.env[name];
  if (!value)
    throw new Error(`Missing env variable ${name} (see .env.example)`);
  return value;
};

type Customer = {
  name: string;
  phone: string;
  email: string;
};

type IntentionInput = {
  /** Price in Egyptian pounds. Converted to piastres (× 100) for Paymob. */
  amountEgp: number;
  /** The line shown on the checkout page and receipt. */
  itemName: string;
  customer: Customer;
  /** Where Paymob sends the patient after paying (success or failure). */
  redirectionUrl: string;
  /** Where Paymob's server POSTs the result (our webhook). */
  notificationUrl: string;
};

/** Paymob needs a first and last name. "Sara Ahmed Ali" → "Sara" + "Ahmed Ali". */
const splitName = (fullName: string) => {
  const [firstName, ...rest] = fullName.trim().split(/\s+/);
  return { firstName, lastName: rest.join(" ") || "NA" };
};

/**
 * Creates a payment intention and returns the URL of Paymob's checkout page.
 * Throws if Paymob refuses the request.
 */
export const createCheckoutUrl = async ({
  amountEgp,
  itemName,
  customer,
  redirectionUrl,
  notificationUrl,
}: IntentionInput) => {
  const secretKey = requireEnv("PAYMOB_SECRET_KEY");
  const publicKey = requireEnv("NEXT_PUBLIC_PAYMOB_PUBLIC_KEY");
  const integrationIds = requireEnv("PAYMOB_INTEGRATION_IDS")
    .split(",")
    .map(Number);

  const amountCents = Math.round(amountEgp * 100);
  const { firstName, lastName } = splitName(customer.name);

  const response = await fetch(INTENTION_URL, {
    method: "POST",
    headers: {
      Authorization: `Token ${secretKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      amount: amountCents,
      currency: "EGP",
      payment_methods: integrationIds,
      items: [{ name: itemName, amount: amountCents, quantity: 1 }],
      // Paymob requires a full billing address; "NA" is its documented placeholder.
      billing_data: {
        first_name: firstName,
        last_name: lastName,
        email: customer.email,
        phone_number: customer.phone,
        apartment: "NA",
        floor: "NA",
        building: "NA",
        street: "NA",
        city: "NA",
        state: "NA",
        country: "EG",
      },
      // Unique per payment, so we can match Paymob's records to ours.
      special_reference: `consultation-${crypto.randomUUID()}`,
      redirection_url: redirectionUrl,
      notification_url: notificationUrl,
    }),
    cache: "no-store",
  });

  if (!response.ok) {
    // Log Paymob's answer on the server (never shown to the patient).
    console.error(
      "Paymob intention failed",
      response.status,
      await response.text(),
    );
    throw new Error(`Paymob intention failed with status ${response.status}`);
  }

  const { client_secret: clientSecret } = (await response.json()) as {
    client_secret: string;
  };

  const url = new URL(CHECKOUT_URL);
  url.searchParams.set("publicKey", publicKey);
  url.searchParams.set("clientSecret", clientSecret);
  return url.toString();
};

/**
 * True when Paymob is set up. The pay form only shows when it is.
 * Checks only the non-secret keys: this runs at build time, and secrets read
 * during the build end up in the build cache (Netlify's secret scan then fails).
 * The secret keys are read only when a payment happens.
 */
export const isPaymobConfigured = () =>
  Boolean(
    process.env.NEXT_PUBLIC_PAYMOB_PUBLIC_KEY &&
    process.env.PAYMOB_INTEGRATION_IDS,
  );

/**
 * HMAC check: proves a payment result really came from Paymob.
 *
 * Paymob joins these transaction fields (in this exact order) into one string,
 * signs it with our HMAC secret (SHA-512) and sends the signature as `hmac`.
 * We compute the same signature; if it matches, nobody changed the data.
 */
const HMAC_FIELDS = [
  "amount_cents",
  "created_at",
  "currency",
  "error_occured",
  "has_parent_transaction",
  "id",
  "integration_id",
  "is_3d_secure",
  "is_auth",
  "is_capture",
  "is_refunded",
  "is_standalone_payment",
  "is_voided",
  "order",
  "owner",
  "pending",
  "source_data.pan",
  "source_data.sub_type",
  "source_data.type",
  "success",
] as const;

/** A transaction's fields, flattened: { "source_data.pan": "2346", order: "123", ... }. */
export type PaymobFields = Record<string, string | undefined>;

const isValidHmac = (
  fields: PaymobFields,
  receivedHmac: string | null | undefined,
) => {
  if (!receivedHmac) return false;
  const message = HMAC_FIELDS.map((field) => fields[field] ?? "").join("");
  const expected = createHmac("sha512", requireEnv("PAYMOB_HMAC_SECRET"))
    .update(message)
    .digest("hex");
  const received = receivedHmac.toLowerCase();
  // timingSafeEqual: compares without leaking how many characters matched.
  return (
    expected.length === received.length &&
    timingSafeEqual(Buffer.from(expected), Buffer.from(received))
  );
};

export type PaymentResult = {
  /** The HMAC matched, so the fields below can be trusted. */
  verified: boolean;
  success: boolean;
  pending: boolean;
  transactionId?: string;
  amountCents?: number;
};

const toResult = (
  fields: PaymobFields,
  hmac: string | null | undefined,
): PaymentResult => {
  const verified = isValidHmac(fields, hmac);
  return {
    verified,
    success: verified && fields.success === "true",
    pending: verified && fields.pending === "true",
    transactionId: fields.id,
    amountCents: fields.amount_cents ? Number(fields.amount_cents) : undefined,
  };
};

/**
 * The "response callback": Paymob sends the patient back to our thank-you page
 * with the transaction in the URL query (?success=true&id=...&hmac=...).
 */
export const readRedirectResult = (
  query: Record<string, string | string[] | undefined>,
) => {
  const fields: PaymobFields = {};
  for (const [key, value] of Object.entries(query)) {
    fields[key] = Array.isArray(value) ? value[0] : value;
  }
  // Some Paymob versions call the order "order_id" in the URL.
  fields.order ??= fields.order_id;
  return toResult(fields, fields.hmac);
};

type ProcessedCallback = {
  type?: string;
  obj?: Record<string, unknown> & {
    order?: { id?: number };
    source_data?: { pan?: string; sub_type?: string; type?: string };
  };
};

/**
 * The "processed callback" (webhook): Paymob's server POSTs the transaction as
 * JSON to /api/paymob/webhook. This is the reliable one: it arrives even if the
 * patient closes the page after paying.
 */
export const readWebhookResult = (
  body: ProcessedCallback,
  hmac: string | null,
) => {
  const obj = body.obj ?? {};
  const fields: PaymobFields = {};
  for (const field of HMAC_FIELDS) {
    if (field === "order") fields.order = obj.order?.id?.toString();
    else if (field.startsWith("source_data.")) {
      const key = field.slice("source_data.".length) as
        | "pan"
        | "sub_type"
        | "type";
      fields[field] = obj.source_data?.[key]?.toString();
    } else {
      const value = obj[field];
      fields[field] =
        value === undefined || value === null ? undefined : String(value);
    }
  }
  return toResult(fields, hmac);
};
