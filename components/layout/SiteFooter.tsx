import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import {
  getClinic,
  getClinics,
  getPage,
  getPosts,
  getSiteSettings,
  localize,
} from "@/lib/content";
import { buildWhatsAppUrl } from "@/lib/whatsapp";
import { bookHref, visibleNavItems } from "./nav-items";

export function SiteFooter() {
  const t = useTranslations("Footer");
  const tNav = useTranslations("Nav");
  const tWhatsApp = useTranslations("WhatsApp");
  const tClinics = useTranslations("Clinics");
  const tHome = useTranslations("Home");
  const locale = useLocale();
  const site = getSiteSettings();
  const navItems = visibleNavItems(getPosts(locale).length > 0);
  const doctorName = localize(site.doctorName, locale);
  const mainClinic = getClinic("new-cairo");
  const mainClinicAddress =
    mainClinic?.address &&
    t("addressLine", {
      address: localize(mainClinic.address, locale),
      city: localize(mainClinic.city, locale),
    });
  // Policy pages Paymob asks for, shown only when their file exists.
  const legalLinks = [
    {
      href: "/privacy",
      label: t("privacy"),
      exists: Boolean(getPage("privacy", locale)),
    },
    {
      href: "/refund-policy",
      label: t("refund"),
      exists: Boolean(getPage("refund-policy", locale)),
    },
  ].filter((link) => link.exists);

  const socialLinks = [
    { label: "Instagram", href: site.social.instagram },
    { label: "TikTok", href: site.social.tiktok },
    { label: "Facebook", href: site.social.facebook },
  ].filter((link): link is { label: string; href: string } =>
    Boolean(link.href),
  );

  const headingClass = "mb-3 font-bold text-white";
  const linkClass = "text-white/75 hover:text-white";

  return (
    <footer className="mt-8 bg-surface-dark text-white/75">
      <div className="mx-auto grid max-w-site gap-8 px-4 py-14 sm:grid-cols-2 lg:grid-cols-5">
        <div>
          {/* The white logo, for the dark band. His name is the alt text. */}
          <Image
            src="/images/brand/logo-full-white.svg"
            alt={doctorName}
            width={586}
            height={320}
            className="h-16 w-auto"
          />
          <p className="mt-3">{localize(site.specialty, locale)}</p>
        </div>

        <nav aria-labelledby="footer-quick-links">
          <h2 id="footer-quick-links" className={headingClass}>
            {t("quickLinks")}
          </h2>
          <ul className="space-y-2">
            {navItems.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className={linkClass}>
                  {tNav(item.key)}
                </Link>
              </li>
            ))}
            {site.onlineConsultation && (
              <li>
                <Link href="/online-consultation" className={linkClass}>
                  {tNav("onlineConsultation")}
                </Link>
              </li>
            )}
            <li>
              <Link href={bookHref} className={linkClass}>
                {tNav("book")}
              </Link>
            </li>
          </ul>
        </nav>

        <nav aria-labelledby="footer-clinics">
          <h2 id="footer-clinics" className={headingClass}>
            {tHome("clinicsTitle")}
          </h2>
          <ul className="space-y-2">
            {getClinics().map((clinic) => (
              <li key={clinic.slug}>
                <Link href={`/clinics/${clinic.slug}`} className={linkClass}>
                  {clinic.name
                    ? localize(clinic.name, locale)
                    : tClinics("title", {
                        label: localize(clinic.label, locale),
                      })}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div>
          <h2 className={headingClass}>{t("contact")}</h2>
          <ul className="space-y-2">
            {mainClinicAddress && (
              <li>
                <span className="block">{t("address")}:</span>
                {mainClinic?.mapsUrl ? (
                  <a
                    href={mainClinic.mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={linkClass}
                  >
                    {mainClinicAddress}
                  </a>
                ) : (
                  <span>{mainClinicAddress}</span>
                )}
              </li>
            )}
            <li>
              <span>{t("phone")}: </span>
              <a
                href={`tel:${site.phone.e164}`}
                dir="ltr"
                className={linkClass}
              >
                {site.phone.display}
              </a>
            </li>
            <li>
              <span>{t("whatsapp")}: </span>
              {/* WhatsApp uses the same number as the phone. */}
              <a
                href={buildWhatsAppUrl(
                  site.whatsappNumber,
                  tWhatsApp("prefilledMessage"),
                )}
                target="_blank"
                rel="noopener noreferrer"
                dir="ltr"
                className={linkClass}
              >
                {site.phone.display}
              </a>
            </li>
            {site.email && (
              <li>
                {/* Label on its own line, so the address fits in one piece. */}
                <span className="block">{t("email")}:</span>
                <a
                  href={`mailto:${site.email}`}
                  dir="ltr"
                  className={`${linkClass} break-all`}
                >
                  {site.email}
                </a>
              </li>
            )}
          </ul>
        </div>

        {socialLinks.length > 0 && (
          <div>
            <h2 className={headingClass}>{t("followUs")}</h2>
            <ul className="space-y-2">
              {socialLinks.map((link) => (
                <li key={link.label}>
                  <a
                    href={link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={linkClass}
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div className="border-t border-white/10">
        {/* Extra bottom padding on mobile so the floating WhatsApp button does not cover this line. */}
        <div className="mx-auto flex max-w-site flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 pt-4 pb-24 text-sm md:pb-4">
          <p>
            {t("copyright", {
              year: new Date().getFullYear(),
              name: doctorName,
            })}
          </p>
          {legalLinks.length > 0 && (
            <nav aria-label={t("legal")}>
              <ul className="flex flex-wrap gap-x-5 gap-y-2">
                {legalLinks.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className={linkClass}>
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          )}
        </div>
      </div>
    </footer>
  );
}
