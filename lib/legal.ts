/**
 * Who Easy Rent legally is, in one place.
 *
 * The Terms, the Privacy Policy, the footer, the JSON-LD and the emails all
 * name the contracting party, and they must name the SAME one.
 *
 * AS OF 2026-12-04 EASY RENT IS NOT INCORPORATED. Do not write "(Pvt) Ltd",
 * "Limited" or "company" anywhere until it is: using those words for an
 * unincorporated business is an offence under the Companies Act, No. 7 of
 * 2007. Until then the operator is the person running the business, trading
 * as "Easy Rent".
 *
 * On incorporation: set `entityName` to the registered name, `isIncorporated`
 * to true, fill `registrationNumber` ("PV …") and `registeredAddress`, and
 * bump `effectiveDate`. If you register "Easy Rent" as a business name
 * instead, put that certificate number in `registrationNumber`.
 * Null fields render as nothing rather than as a placeholder.
 */
export const LEGAL = {
  /** The trading name now; the registered name once incorporated. */
  entityName: 'Easy Rent',
  /** Flip on incorporation — it switches "business" to "company" in the Terms. */
  isIncorporated: false,
  /**
   * The individual who operates Easy Rent while it is unincorporated, if you
   * choose to name them (a contract binds a real person either way). Null
   * renders nothing.
   */
  operatorName: null as string | null,
  /** Company ('PV …') or business-name registration number — null renders nothing. */
  registrationNumber: null as string | null,
  /** Registered office — null renders nothing. */
  registeredAddress: null as string | null,
  /** General enquiries and legal notices. */
  contactEmail: 'hello@easyrent.lk',
  /** Data-protection requests (access, correction, erasure). */
  privacyEmail: 'hello@easyrent.lk',
  /** Reports of fraud, unlawful content or IP infringement. */
  reportEmail: 'hello@easyrent.lk',
  siteUrl: 'https://easyrent.lk',
  /**
   * The date the CURRENT text of the Terms and Privacy Policy took effect.
   * Never `new Date()`: a "last updated" that changes on every page load
   * misstates when the terms changed, which is the one thing it is for.
   * Bump it only when the substance of either document changes.
   */
  effectiveDate: '16 December 2026',
} as const;
