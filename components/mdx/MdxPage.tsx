import { getFormatter, getTranslations } from "next-intl/server";
import type { Page } from "@/lib/content";
import { MdxContent } from "./MdxContent";

/** A simple text page from content/pages (privacy policy, refund policy): title, date, body. */
export const MdxPage = async ({ page }: { page: Page }) => {
  const t = await getTranslations("Privacy");
  const format = await getFormatter();

  return (
    <article className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="text-3xl font-bold sm:text-4xl">{page.title}</h1>
      {page.updatedAt && (
        <p className="mt-3 text-ink-muted">
          {t.rich("updatedAt", {
            date: () => (
              <time dateTime={page.updatedAt}>
                {format.dateTime(new Date(page.updatedAt!), { dateStyle: "long" })}
              </time>
            ),
          })}
        </p>
      )}
      <div className="mt-8">
        <MdxContent source={page.body} />
      </div>
    </article>
  );
};
