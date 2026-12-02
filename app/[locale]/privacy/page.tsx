import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { MdxPage } from "@/components/mdx/MdxPage";
import { routing } from "@/i18n/routing";
import { getAvailableLocales, getPage } from "@/lib/content";
import { buildPageMetadata } from "@/lib/seo";

export const generateMetadata = async ({ params }: PageProps<"/[locale]/privacy">): Promise<Metadata> => {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const page = getPage("privacy", locale);
  if (!page) return {};
  return buildPageMetadata({
    locale,
    path: "/privacy",
    locales: getAvailableLocales("page", "privacy"),
    noindex: page.noindex,
    title: page.title, description: page.metaDescription });
};

/** /privacy: content/pages/privacy/<locale>.mdx. 404 if that language has no file. */
const PrivacyPage = async ({ params }: PageProps<"/[locale]/privacy">) => {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();

  const page = getPage("privacy", locale);
  if (!page) notFound();

  return <MdxPage page={page} />;
};

export default PrivacyPage;
