import { z } from "zod";
import { getSiteSettings } from "@/lib/content";
import { createCheckoutUrl } from "@/lib/paymob";
import { localizedPath, siteUrl } from "@/lib/seo";

/**
 * POST /api/checkout
 *
 * The online consultation form posts here. We check the data, ask Paymob for
 * a payment, and redirect the patient to Paymob's checkout page.
 * The price comes from content/site.ts on the server, never from the form,
 * so nobody can change what they pay.
 */

/**
 * "٠١٠" (Arabic keyboard) or "۰۱۰" (Persian) → "010". Other characters stay.
 * Their Unicode codes are 0x660–0x669 and 0x6F0–0x6F9, so the last hex digit
 * (code % 16) is the digit itself.
 */
const toLatinDigits = (text: string) =>
  text.replace(/[٠-٩۰-۹]/g, (digit) => String(digit.charCodeAt(0) % 16));

const checkoutForm = z.object({
  name: z.string().trim().min(2).max(100),
  // Egyptian or international numbers: digits, spaces, an optional leading +.
  phone: z
    .string()
    .trim()
    .transform(toLatinDigits)
    .pipe(z.string().regex(/^\+?[\d\s-]{8,20}$/)),
  email: z.email(),
});

/** 303 = "see other": the browser follows it with a normal GET. */
const redirectTo = (url: string) => Response.redirect(url, 303);

export const POST = async (request: Request) => {
  const formData = Object.fromEntries(await request.formData());
  const locale = formData.locale === "en" ? "en" : "ar";
  const pageUrl = `${siteUrl}${localizedPath("/online-consultation", locale)}`;

  const consultation = getSiteSettings().onlineConsultation;
  if (!consultation) return redirectTo(pageUrl);

  const parsed = checkoutForm.safeParse(formData);
  if (!parsed.success) return redirectTo(`${pageUrl}?error=form#pay`);

  const { name, phone, email } = parsed.data;

  try {
    const checkoutUrl = await createCheckoutUrl({
      amountEgp: consultation.priceEgp,
      itemName: "Online consultation - Dr. Ramy Agamy",
      customer: { name, phone, email },
      redirectionUrl: `${siteUrl}${localizedPath("/online-consultation/thank-you", locale)}`,
      notificationUrl: `${siteUrl}/api/paymob/webhook`,
    });
    return redirectTo(checkoutUrl);
  } catch (error) {
    console.error(error);
    return redirectTo(`${pageUrl}?error=payment#pay`);
  }
};
