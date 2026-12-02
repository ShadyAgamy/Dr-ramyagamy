import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { MdxPage } from "@/components/mdx/MdxPage";
import { routing } from "@/i18n/routing";
import { getAvailableLocales, getPage } from "@/lib/content";
import { buildPageMetadata } from "@/lib/seo";

export const generateMetadata = async ({ params }: PageProps<"/[locale]/refund-policy">): Promise<Metadata> => {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const page = getPage("refund-policy", locale);
  if (!page) return {};
  return buildPageMetadata({
    locale,
    path: "/refund-policy",
    locales: getAvailableLocales("page", "refund-policy"),
    noindex: page.noindex,
    title: page.title,
    description: page.metaDescription,
  });
};

/** /refund-policy: content/pages/refund-policy/<locale>.mdx. Paymob requires this page. */
const RefundPolicyPage = async ({ params }: PageProps<"/[locale]/refund-policy">) => {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();

  const page = getPage("refund-policy", locale);
  if (!page) notFound();

  return <MdxPage page={page} />;
};

export default RefundPolicyPage;
