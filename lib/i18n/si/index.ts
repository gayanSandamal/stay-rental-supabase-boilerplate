/**
 * Sinhala (සිංහල) website copy, keyed by the English source text.
 *
 * One file per area of the site, merged here. A native reviewer reads these
 * files and nothing else; `docs/i18n-sinhala-review.md` explains the choices.
 *
 * HOUSE STYLE — the same words for the same things everywhere:
 *   listing / ad ............ දැන්වීම        (never "ලැයිස්තුව")
 *   post a listing .......... දැන්වීමක් පළ කරන්න
 *   owner / landlord ........ හිමිකරු         (everyday word in rental ads)
 *   renter / tenant ......... කුලීකරු
 *   for rent ................ කුලියට
 *   free of charge .......... නොමිලේ          (never ලාභ / අඩු මිල — "cheap")
 *   verified ................ තහවුරු කළ
 *   contact number .......... දුරකථන අංකය
 *   sign in / sign out ...... පිවිසෙන්න / ඉවත් වන්න
 *   property ................ දේපළ
 *   rent (the money) ........ කුලිය / මාසික කුලිය
 *   deposit / key money ..... තැන්පතුව / අත්තිකාරම් මුදල (key money)
 *   power backup ............ විදුලි බැකප්
 *   (Code-mixed words Sri Lankans actually use stay in English: WhatsApp,
 *    Wi-Fi, fibre internet, AC, A/C, apartment names, place names.)
 *
 * RULES (tested in tests/unit/i18n.test.ts):
 *  - keep every `<tag>…</tag>` and `{placeholder}` from the English;
 *  - every value must contain Sinhala script;
 *  - no key may appear in two files (one meaning, one translation).
 */

import { auth } from './auth';
import { common } from './common';
import { dashboard } from './dashboard';
import { home } from './home';
import { listing } from './listing';
import { listings } from './listings';
import { pages } from './pages';

export const SI_SECTIONS = { common, home, listings, listing, pages, auth, dashboard } as const;

export const SI: Record<string, string> = Object.assign({}, ...Object.values(SI_SECTIONS));
