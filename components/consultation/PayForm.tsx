import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { LockIcon } from "@/components/ui/icons";
import type { Locale } from "@/lib/content";
import { CheckoutError } from "./CheckoutError";

type PayFormProps = {
  locale: Locale;
  /** The formatted price, e.g. "١٬٠٠٠ ج.م.‏". */
  price: string;
};

const inputClass =
  "w-full rounded-xl border border-line bg-cream px-4 py-3 text-ink";

/**
 * The online consultation pay form. A plain HTML form: the browser posts it to
 * /api/checkout, which redirects to Paymob's checkout page. No JavaScript needed.
 */
export const PayForm = async ({ locale, price }: PayFormProps) => {
  const t = await getTranslations("Consultation");

  return (
    <form
      action="/api/checkout"
      method="post"
      className="flex max-w-xl flex-col gap-5 rounded-card bg-surface p-6 shadow-soft"
    >
      {/* The error message reads the URL (?error=...), so it renders in the browser. */}
      <Suspense>
        <CheckoutError
          messages={{
            form: t("form.errorForm"),
            payment: t("form.errorPayment"),
          }}
        />
      </Suspense>

      <input type="hidden" name="locale" value={locale} />

      <label className="flex flex-col gap-2 font-medium">
        {t("form.name")}
        <input
          name="name"
          required
          minLength={2}
          maxLength={100}
          autoComplete="name"
          className={inputClass}
        />
      </label>

      <label className="flex flex-col gap-2 font-medium">
        {t("form.phone")}
        <input
          name="phone"
          type="tel"
          required
          // Also accepts Arabic digits (٠-٩); the server converts them.
          pattern="\+?[\d\s\-٠-٩۰-۹]{8,20}"
          autoComplete="tel"
          dir="ltr"
          placeholder="01xxxxxxxxx"
          className={`${inputClass} text-start`}
        />
        <span className="text-sm font-normal text-ink-muted">
          {t("form.phoneHint")}
        </span>
      </label>

      <label className="flex flex-col gap-2 font-medium">
        {t("form.email")}
        <input
          name="email"
          type="email"
          required
          maxLength={100}
          autoComplete="email"
          dir="ltr"
          className={`${inputClass} text-start`}
        />
        <span className="text-sm font-normal text-ink-muted">
          {t("form.emailHint")}
        </span>
      </label>

      <p className="rounded-xl bg-peach p-4 text-sm">{t("form.privacyNote")}</p>

      <button
        type="submit"
        className="inline-flex items-center justify-center gap-2 rounded-button bg-brand px-5 py-3 font-bold text-ink shadow-soft transition hover:opacity-90"
      >
        <LockIcon className="size-5" />
        {t("form.submit", { price })}
      </button>
      <p className="text-center text-sm text-ink-muted">
        {t("form.methodsNote")}
      </p>
    </form>
  );
};
