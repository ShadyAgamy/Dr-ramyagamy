"use client";

import { useSearchParams } from "next/navigation";

type CheckoutErrorProps = {
  messages: { form: string; payment: string };
};

/**
 * Shows why the payment didn't start. /api/checkout sends the patient back
 * with ?error=form (invalid data) or ?error=payment (Paymob refused).
 * A client component because the page itself is static and can't read the URL.
 */
export const CheckoutError = ({ messages }: CheckoutErrorProps) => {
  const error = useSearchParams().get("error");
  if (error !== "form" && error !== "payment") return null;

  return (
    <p role="alert" className="rounded-xl border border-red-300 bg-red-50 p-4 text-red-800">
      {messages[error]}
    </p>
  );
};
