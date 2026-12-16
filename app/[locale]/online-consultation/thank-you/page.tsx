import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { WhatsAppIcon } from "@/components/ui/icons";
import { PageHeader } from "@/components/ui/PageHeader";
import { routing } from "@/i18n/routing";
import { getSiteSettings } from "@/lib/content";
import { readRedirectResult } from "@/lib/paymob";
import { buildPageMetadata } from "@/lib/seo";
import { buildWhatsAppUrl } from "@/lib/whatsapp";

type ThankYouProps = PageProps<"/[locale]/online-consultation/thank-you">;

export const generateMetadata = async ({ params }: ThankYouProps): Promise<Metadata> => {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations("Consultation");
  // Only reached after paying, so Google shouldn't index it.
  return buildPageMetadata({
    locale,
    path: "/online-consultation/thank-you",
    title: t("thankYou.metaTitle"),
    noindex: true,
  });
};

type Status = "success" | "pending" | "failed" | "unknown";

/**
 * /online-consultation/thank-you: Paymob sends the patient here after paying,
 * with the result in the URL. We check its HMAC signature before trusting it,
 * so typing ?success=true by hand shows "unknown", not "paid".
 * Rendered on each request (it reads the URL), unlike the other pages.
 */
const ThankYouPage = async ({ params, searchParams }: ThankYouProps) => {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();

  const site = getSiteSettings();
  const t = await getTranslations("Consultation");
  const result = readRedirectResult(await searchParams);

  const status: Status = !result.verified
    ? "unknown"
    : result.success
      ? "success"
      : result.pending
        ? "pending"
        : "failed";

  const whatsappMessage =
    status === "success" && result.transactionId
      ? t("thankYou.whatsappPaid", { transactionId: result.transactionId })
      : t("thankYou.whatsappHelp");

  return (
    <>
      {/* The page has read Paymob's data above. Now remove it from the address bar,
          so it isn't saved in browser history or sent to Google Analytics.
          An inline script runs while the HTML loads, before GTM starts. */}
      <script
        dangerouslySetInnerHTML={{
          __html: "history.replaceState(null, '', location.pathname)",
        }}
      />
      <PageHeader title={t(`thankYou.${status}.title`)} intro={t(`thankYou.${status}.text`)}>
      {status === "success" && result.transactionId && (
        <p className="max-w-2xl rounded-card bg-surface p-5 shadow-soft">
          {t("thankYou.transactionLabel")}:{" "}
          <strong dir="ltr" className="font-mono">
            {result.transactionId}
          </strong>
        </p>
      )}
      <div className="mt-2 flex flex-wrap gap-3">
        <ButtonLink href={buildWhatsAppUrl(site.whatsappNumber, whatsappMessage)} variant="whatsapp" external>
          <WhatsAppIcon className="size-5" />
          {t("thankYou.whatsapp")}
        </ButtonLink>
        {status === "failed" ? (
          <ButtonLink href="/online-consultation#pay" variant="secondary">
            {t("thankYou.tryAgain")}
          </ButtonLink>
        ) : (
          <ButtonLink href="/" variant="secondary">
            {t("thankYou.home")}
          </ButtonLink>
        )}
      </div>
    </PageHeader>
    </>
  );
};

export default ThankYouPage;
