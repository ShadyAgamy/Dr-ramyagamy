import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getFormatter, getTranslations } from "next-intl/server";
import { PayForm } from "@/components/consultation/PayForm";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { CheckIcon, LockIcon, WhatsAppIcon } from "@/components/ui/icons";
import { PageHeader } from "@/components/ui/PageHeader";
import { Section } from "@/components/ui/Section";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { getPage, getSiteSettings } from "@/lib/content";
import { isPaymobConfigured } from "@/lib/paymob";
import { buildPageMetadata } from "@/lib/seo";
import { buildWhatsAppUrl } from "@/lib/whatsapp";

export const generateMetadata = async ({
  params,
}: PageProps<"/[locale]/online-consultation">): Promise<Metadata> => {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations("Consultation");
  return buildPageMetadata({
    locale,
    path: "/online-consultation",
    title: t("title"),
    description: t("description"),
  });
};

/**
 * /online-consultation: price, methods, steps and the pay form. The form posts to
 * /api/checkout (Paymob). It stays hidden until the Paymob keys are set.
 */
const OnlineConsultationPage = async ({
  params,
}: PageProps<"/[locale]/online-consultation">) => {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();

  const site = getSiteSettings();
  const consultation = site.onlineConsultation;
  if (!consultation) notFound();

  const t = await getTranslations("Consultation");
  const tWhatsApp = await getTranslations("WhatsApp");
  const format = await getFormatter();
  const steps = t.raw("steps") as { title: string; text: string }[];
  const hasRefundPage = Boolean(getPage("refund-policy", locale));
  const canPayOnline = isPaymobConfigured();
  const price = format.number(consultation.priceEgp, {
    style: "currency",
    currency: "EGP",
    maximumFractionDigits: 0,
  });

  return (
    <>
      <PageHeader title={t("title")} intro={t("intro")}>
        <div className="mt-2 flex max-w-3xl flex-col gap-5 rounded-card bg-surface p-6 shadow-soft sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-ink-muted">{t("priceLabel")}</p>
            <p className="text-3xl font-bold">{price}</p>
            <p className="text-sm text-ink-muted">{t("priceNote")}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            {canPayOnline && (
              <ButtonLink href="#pay" external>
                <LockIcon className="size-5" />
                {t("pay")}
              </ButtonLink>
            )}
            <ButtonLink
              href={buildWhatsAppUrl(
                site.whatsappNumber,
                tWhatsApp("consultationMessage"),
              )}
              variant="whatsapp"
              external
            >
              <WhatsAppIcon className="size-5" />
              {t("book")}
            </ButtonLink>
          </div>
        </div>
      </PageHeader>

      <Section title={t("methodsTitle")}>
        <ul className="grid gap-4 sm:grid-cols-3">
          {consultation.methods.map((method) => (
            <li
              key={method}
              className="flex items-center gap-3 rounded-card bg-surface p-5 font-bold shadow-soft"
            >
              <CheckIcon className="size-5 shrink-0 text-brand-strong" />
              {t(`methods.${method}`)}
            </li>
          ))}
        </ul>
      </Section>

      <Section title={t("stepsTitle")}>
        <ol className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((step, index) => (
            <li
              key={step.title}
              className="flex flex-col gap-3 rounded-card bg-surface p-6 shadow-soft"
            >
              <span className="grid size-10 place-items-center rounded-full bg-brand font-bold text-ink">
                {format.number(index + 1)}
              </span>
              <h3 className="text-lg font-bold">{step.title}</h3>
              <p className="text-ink-muted">{step.text}</p>
            </li>
          ))}
        </ol>

        <div className="mt-6 flex flex-col gap-4">
          <div className="flex items-start gap-3 rounded-card bg-peach p-5">
            <LockIcon className="mt-1 size-5 shrink-0 text-brand-strong" />
            <p>{t("securePayment")}</p>
          </div>
          <p className="rounded-card border border-brand-soft bg-surface p-5">
            <strong>{t("refundTitle")}:</strong> {t("refundText")}{" "}
            {hasRefundPage && (
              <Link
                href="/refund-policy"
                className="font-medium text-brand-strong underline underline-offset-4"
              >
                {t("refundLink")}
              </Link>
            )}
          </p>
        </div>
      </Section>

      {canPayOnline && (
        <Section id="pay" title={t("form.title")}>
          <p className="mb-6 max-w-2xl text-ink-muted">{t("form.intro")}</p>
          <PayForm locale={locale} price={price} />
        </Section>
      )}
    </>
  );
};

export default OnlineConsultationPage;
