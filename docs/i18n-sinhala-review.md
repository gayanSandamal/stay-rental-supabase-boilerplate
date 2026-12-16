# Sinhala website copy — review sheet

Every Sinhala string the website shows is listed in the tables at the end of
this file, next to the English it replaces. **This is the document to hand a
native Sinhala speaker.** The tables are generated from `lib/i18n/si/*.ts` by
`pnpm i18n:review-sheet`, so they always match what the site renders.

The Sinhala was written by an AI assistant, not by a native speaker. It aims
for the natural, polite register of a Sri Lankan website, but it has **not yet
been reviewed by a native speaker**. Please treat every row as a draft.

## Why the first version "looked weird"

The first release translated only the header, menus, homepage hero and
footer, so every page switched between Sinhala and English halfway down. It
also left the wording itself unreviewed. Translating more of the site safely
means avoiding the classic trap: building a sentence from separately
translated pieces (an English sentence, a bold word, a link). English word
order is not Sinhala word order (Sinhala puts the verb last), so glued pieces
come out in the wrong order and read like a machine translation.

This version is built to avoid both problems:

- **Whole sentences, never fragments.** A sentence with a bold word or a styled
  span is one message with markup inside it, for example
  `'<b>Founding landlords:</b> listing is …'`. The translator places the span
  wherever Sinhala grammar wants it.
- **Numbers and names are placeholders**, such as `'{n} active listings'` →
  `'සක්‍රිය දැන්වීම් {n}ක්'`, so the number lands where Sinhala puts it.
- **One word for one thing, everywhere** (see the glossary below).
- **Coverage is enforced.** `pnpm i18n:missing` lists every string still
  without Sinhala, and `tests/unit/i18n.test.ts` fails if any exist.

## Glossary (house style)

| English | Sinhala | Note |
|---|---|---|
| listing / ad | දැන්වීම | never "ලැයිස්තුව" (that means a list) |
| post a listing | දැන්වීමක් පළ කරන්න | |
| owner / landlord | හිමිකරු | |
| renter / tenant | කුලීකරු | |
| free of charge | නොමිලේ | never ලාභ / අඩු මිල ("cheap"), which the test also blocks |
| verified | තහවුරු කළ | |
| contact number | දුරකථන අංකය | |
| sign in / sign up | පිවිසෙන්න / ලියාපදිංචි වන්න | |
| password | මුරපදය | |
| property | දේපළ / නිවස | දේපළ in headings, නිවස in everyday sentences |
| deposit / key money | තැන්පතුව / අත්තිකාරම් මුදල | |
| power backup | විදුලි බැකප් | |
| dashboard | පාලක පුවරුව | |
| alerts (saved search) | දැනුම්දීම් | |
| archive (a listing) | සංරක්ෂණය කරන්න | |
| broker | තැරැව්කරු | |
| leads (renter requests) | කුලීකරු ඉල්ලීම් | |

Kept in English on purpose: WhatsApp, Facebook, Instagram, TikTok, Claude,
Easy Rent, place names (search matches English names), LKR amounts, and plan
or product names (Premium, Pro, Agency, Boost, Featured, Urgent). Reply
keywords such as **YES**, **NO**, **STOP**, **REMOVE** and **LINK** also stay in
English, because the WhatsApp bot matches exactly those words.

## Choices a reviewer should check first

1. **Register.** Polite but conversational, for example "අපි ඔබ වෙනුවෙන් කරන්නම්"
   rather than formal written Sinhala. Tell us if it should be more formal.
2. **දේපළ vs නිවස.** "Property" is දේපළ in headings and buttons ("ඔබේ දේපළ පළ
   කරන්න") and නිවස in running text.
3. **"Featured" = විශේෂිත** in body text, but the product name "Featured" stays
   in English where it is a price-list item.
4. **"Saved alerts" = සුරැකි දැනුම්දීම්.**
5. **"Archive" = සංරක්ෂණය කරන්න.** An alternative is "ඉවත් කරන්න" (remove),
   but that collides with the real "remove" action.
6. **Claude connector steps** quote Claude's own menu labels in English
   ("Settings → Connectors", "Add custom connector"), because that is what the
   person sees in Claude.

## What is translated, and what is not

Translated: every public page, sign in / sign up / password reset, the
first-visit language picker, the landlord dashboard (overview, listings,
listing form, analytics, settings, security, saved alerts, business account,
leads, social, connected apps), and the shared dialogs, banners and
notifications.

Not translated, on purpose:

- **Back Office** (`/back-office/**`) and ops-only screens such as the listing
  approval form and the reject dialog. These are staff tools.
- **Legal pages.** The privacy policy and terms of service keep their English
  text, which is the binding version. A Sinhala note at the top says so.
- **Page titles and meta descriptions** (browser tab, Google snippet). The
  server never reads the language choice, so Google indexes English. Sinhala
  SEO needs `/si/` URLs, which is a separate project.
- **Error messages from the API** (for example "Listing not found"). Errors
  raised in the browser and by sign-in actions are translated.
- **Tooltips rendered on the server** (`title="…"` on verification badges).
- **The OAuth consent screen** (`/oauth/authorize`).

## How to fix a translation

1. Find the row below and note its file (the heading names it).
2. Edit the value in that `lib/i18n/si/<file>.ts`. Keep every `<b>…</b>`,
   `<g>…</g>` and `{placeholder}` exactly as in the English.
3. Run `pnpm i18n:review-sheet` to refresh this file, and
   `npx vitest run tests/unit/i18n.test.ts`.

## All strings

<!-- review-sheet:start -->

### Shared: header, menus, footer, buttons (`lib/i18n/si/common.ts`, 105)

| # | English | සිංහල |
|---|---|---|
| 1 | Language | භාෂාව |
| 2 | Home | මුල් පිටුව |
| 3 | Browse Listings | දැන්වීම් බලන්න |
| 4 | Areas | ප්‍රදේශ |
| 5 | List Property | දැන්වීමක් පළ කරන්න |
| 6 | How to Use | භාවිතා කරන්නේ කෙසේද |
| 7 | HOMES FOR RENT · SRI LANKA | කුලී නිවාස · ශ්‍රී ලංකාව |
| 8 | Search rentals | කුලී නිවාස සොයන්න |
| 9 | Nugegoda, Kandy, Colombo 5… | උදා: Nugegoda, Kandy, Colombo 5… |
| 10 | Close search | සෙවීම වසන්න |
| 11 | Open menu | මෙනුව විවෘත කරන්න |
| 12 | Close menu | මෙනුව වසන්න |
| 13 | Sign In | පිවිසෙන්න |
| 14 | Sign out | ඉවත් වන්න |
| 15 | Dashboard | පාලක පුවරුව |
| 16 | Notifications | දැනුම්දීම් |
| 17 | Mark all as read | සියල්ල කියවූ ලෙස සලකුණු කරන්න |
| 18 | No notifications yet | තවම දැනුම්දීම් නැත |
| 19 | Back | ආපසු |
| 20 | Close | වසන්න |
| 21 | Cancel | අවලංගු කරන්න |
| 22 | Save | සුරකින්න |
| 23 | Save changes | වෙනස්කම් සුරකින්න |
| 24 | Saving | සුරකිමින් |
| 25 | Saving… | සුරකිමින්… |
| 26 | Loading | පූරණය වෙමින් |
| 27 | Loading… | පූරණය වෙමින්… |
| 28 | Continue | ඉදිරියට |
| 29 | Next | ඊළඟ |
| 30 | Previous | පෙර |
| 31 | Edit | සංස්කරණය |
| 32 | Delete | මකන්න |
| 33 | Remove | ඉවත් කරන්න |
| 34 | Confirm | තහවුරු කරන්න |
| 35 | Try again | නැවත උත්සාහ කරන්න |
| 36 | Something went wrong. Please try again. | යම් දෝෂයක් සිදු විය. කරුණාකර නැවත උත්සාහ කරන්න. |
| 37 | View all | සියල්ල බලන්න |
| 38 | Show more | තවත් පෙන්වන්න |
| 39 | Show less | අඩුවෙන් පෙන්වන්න |
| 40 | Learn more | තවත් දැනගන්න |
| 41 | per month | මසකට |
| 42 | /month | /මසකට |
| 43 | /mo | /මසකට |
| 44 | month | මාසය |
| 45 | months | මාස |
| 46 | Yes | ඔව් |
| 47 | No | නැත |
| 48 | 100% Free of Charge | සම්පූර්ණයෙන්ම නොමිලේ |
| 49 | Free to List | නොමිලේ පළ කළ හැක |
| 50 | No listing fees, no commission, no subscription. | දැන්වීම් ගාස්තු නැත. කොමිස් නැත. මාසික ගාස්තු නැත. |
| 51 | Listing is free and unlimited. Pay only if you want extra visibility. | දැන්වීම් පළ කිරීම නොමිලේ, ඕනෑ තරම් පළ කළ හැක. මුදල් ගෙවන්නේ දැන්වීම වැඩි දෙනෙකුට පෙන්වීමට අවශ්‍ය නම් පමණයි. |
| 52 | Browsing, searching and contacting owners is 100% free of charge. | දැන්වීම් බැලීම, සෙවීම සහ හිමිකරුවන් ඇමතීම සම්පූර්ණයෙන්ම නොමිලේ. |
| 53 | Listing your property is free and unlimited, with no commission when you find a tenant. | ඔබේ දේපළ පළ කිරීම නොමිලේ, ඕනෑ තරම් පළ කළ හැක. කුලීකරුවෙකු ලැබුණත් කොමිස් අය කරන්නේ නැත. |
| 54 | Totally, 100% free of charge | සම්පූර්ණයෙන්ම නොමිලේ |
| 55 | Every listing | සෑම දැන්වීමකම |
| 56 | Contacts verified | දුරකථන අංක තහවුරු කර ඇත |
| 57 | Renters & landlords | කුලීකරුවන්ට සහ හිමිකරුවන්ට |
| 58 | 100% free | සම්පූර්ණයෙන්ම නොමිලේ |
| 59 | Founding Landlords | මුල්ම හිමිකරුවන්ට |
| 60 | Free to list | නොමිලේ පළ කළ හැක |
| 61 | Across Sri Lanka | දිවයින පුරා |
| 62 | Direct contact | හිමිකරු සමඟ සෘජුවම |
| 63 | Phone & WhatsApp | දුරකථනය සහ WhatsApp |
| 64 | Avg. response | සාමාන්‍ය ප්‍රතිචාරය |
| 65 | Under 24h | පැය 24ක් ඇතුළත |
| 66 | Sri Lanka’s Verified Rental Platform — Now Launching | ශ්‍රී ලංකාවේ තහවුරු කළ කුලී නිවාස වෙබ් අඩවිය — දැන් විවෘතයි |
| 67 | Sri Lanka’s #1 Verified Rental Platform | ශ්‍රී ලංකාවේ අංක 1 තහවුරු කළ කුලී නිවාස වෙබ් අඩවිය |
| 68 | Find Your Perfect | ඔබට ගැළපෙන |
| 69 | Rental in Sri Lanka | කුලී නිවස සොයාගන්න |
| 70 | Search, browse and contact owners <free>free of charge</free>. Mid- to long-term — <verified>verified</verified> contact numbers, straight from the owner. | කුලී නිවාස සොයන්න, බලන්න, හිමිකරුවන් අමතන්න — <free>සම්පූර්ණයෙන්ම නොමිලේ</free>. මාස කිහිපයක සිට දිගු කාලයක් දක්වා කුලියට — හිමිකරුගෙන්ම ලැබෙන <verified>තහවුරු කළ</verified> දුරකථන අංක සමඟ. |
| 71 | City, area, district… | නගරය හෝ ප්‍රදේශය (උදා: Nugegoda) |
| 72 | Search | සොයන්න |
| 73 | Browse All Listings | සියලු දැන්වීම් බලන්න |
| 74 | List Your Property — Free | ඔබේ දේපළ නොමිලේ පළ කරන්න |
| 75 | List Your Property | ඔබේ දේපළ පළ කරන්න |
| 76 | How It Works | ක්‍රියා කරන ආකාරය |
| 77 | Ready to find your <gold>perfect home?</gold> | <gold>ඔබට ගැළපෙන නිවස</gold> සොයාගන්න සූදානම්ද? |
| 78 | Ready to find your <gold>next tenant?</gold> | <gold>හොඳ කුලීකරුවෙකු</gold> සොයාගන්න සූදානම්ද? |
| 79 | List as a founding landlord — totally, 100% free of charge. Tenants call or WhatsApp you directly. | මුල්ම හිමිකරුවෙකු ලෙස ඔබේ දේපළ පළ කරන්න — සම්පූර්ණයෙන්ම නොමිලේ. කුලීකරුවන් ඔබට කෙලින්ම කෝල් කරයි, නැත්නම් WhatsApp කරයි. |
| 80 | List as a founding landlord — free and unlimited. Tenants call or WhatsApp you directly. | මුල්ම හිමිකරුවෙකු ලෙස ඔබේ දේපළ පළ කරන්න — නොමිලේ, ඕනෑ තරම්. කුලීකරුවන් ඔබට කෙලින්ම කෝල් කරයි, නැත්නම් WhatsApp කරයි. |
| 81 | We verify contact numbers and check listings, and every listing shows you what was checked. Browsing and contacting owners is 100% free of charge. | අපි දුරකථන අංක තහවුරු කර දැන්වීම් පරීක්ෂා කරනවා. පරීක්ෂා කළ දේ සෑම දැන්වීමකම ඔබට පෙනේ. දැන්වීම් බැලීම සහ හිමිකරුවන් ඇමතීම සම්පූර්ණයෙන්ම නොමිලේ. |
| 82 | We verify contact numbers and check listings, and every listing shows you what was checked. | අපි දුරකථන අංක තහවුරු කර දැන්වීම් පරීක්ෂා කරනවා. පරීක්ෂා කළ දේ සෑම දැන්වීමකම ඔබට පෙනේ. |
| 83 | Manage your listings in one place and let qualified tenants contact you directly — 100% free of charge. | ඔබේ සියලු දැන්වීම් එකම තැනකින් කළමනාකරණය කරන්න. සුදුසු කුලීකරුවන් ඔබව කෙලින්ම අමතයි — සම්පූර්ණයෙන්ම නොමිලේ. |
| 84 | Manage your listings in one place and let qualified tenants contact you directly. | ඔබේ සියලු දැන්වීම් එකම තැනකින් කළමනාකරණය කරන්න. සුදුසු කුලීකරුවන් ඔබව කෙලින්ම අමතයි. |
| 85 | Find checked mid- to long-term rentals and deal with the owner directly, 100% free of charge. | පරීක්ෂා කළ, දිගු කාලීන කුලී නිවාස සොයාගෙන හිමිකරු සමඟ කෙලින්ම කතා කරන්න — සම්පූර්ණයෙන්ම නොමිලේ. |
| 86 | Find checked mid- to long-term rentals and deal with the owner directly. | පරීක්ෂා කළ, දිගු කාලීන කුලී නිවාස සොයාගෙන හිමිකරු සමඟ කෙලින්ම කතා කරන්න. |
| 87 | Sri Lanka’s 100% free platform for mid- to long-term rentals. Deal with the owner directly. | දිගු කාලීන කුලී නිවාස සඳහා ශ්‍රී ලංකාවේ සම්පූර්ණයෙන්ම නොමිලේ වෙබ් අඩවිය. හිමිකරු සමඟ කෙලින්ම කතා කරන්න. |
| 88 | Sri Lanka’s platform for mid- to long-term rentals. Free to list. Deal with the owner directly. | දිගු කාලීන කුලී නිවාස සඳහා ශ්‍රී ලංකාවේ වෙබ් අඩවිය. දැන්වීම් පළ කිරීම නොමිලේ. හිමිකරු සමඟ කෙලින්ම කතා කරන්න. |
| 89 | Contact numbers verified | දුරකථන අංක තහවුරු කර ඇත |
| 90 | Renters | කුලීකරුවන්ට |
| 91 | Landlords | හිමිකරුවන්ට |
| 92 | Company | Easy Rent ගැන |
| 93 | Rentals by area | ප්‍රදේශ අනුව |
| 94 | Apartments | මහල් නිවාස |
| 95 | Houses | නිවාස |
| 96 | Rooms | කාමර |
| 97 | Landlord Login | හිමිකරු පිවිසුම |
| 98 | Manage Listings | මගේ දැන්වීම් |
| 99 | My Dashboard | මගේ පාලක පුවරුව |
| 100 | Create Account | ගිණුමක් සාදන්න |
| 101 | All areas | සියලු ප්‍රදේශ |
| 102 | All rights reserved. | සියලු හිමිකම් ඇවිරිණි. |
| 103 | Privacy Policy | පෞද්ගලිකත්ව ප්‍රතිපත්තිය |
| 104 | Terms of Service | සේවා නියමයන් |
| 105 | Renting Safely | ආරක්ෂිතව කුලියට ගන්න |

### Homepage (`lib/i18n/si/home.ts`, 149)

| # | English | සිංහල |
|---|---|---|
| 1 | Contact owners and agents directly — 100% free of charge | හිමිකරුවන් හා නියෝජිතයන් සමඟ කෙලින්ම කතා කරන්න — 100%ක්ම නොමිලේ |
| 2 | Contact owners and agents directly | හිමිකරුවන් හා නියෝජිතයන් සමඟ කෙලින්ම කතා කරන්න |
| 3 | Active Listings | සක්‍රිය දැන්වීම් |
| 4 | Available right now | දැන් ලබාගත හැකි |
| 5 | Checked Listings | පරීක්ෂා කළ දැන්වීම් |
| 6 | Reviewed before going live | පළ කිරීමට පෙර පරීක්ෂා කළ |
| 7 | Direct | කෙලින්ම |
| 8 | Owner Contact | හිමිකරු සම්බන්ධතා |
| 9 | Phone & WhatsApp, verified | දුරකථන හා WhatsApp, තහවුරු කළ |
| 10 | To list and to rent — no fees, no commission | දැන්වීම් පළ කිරීමට හා කුලියට ගැනීමට — ගාස්තු නැත, කොමිස් නැත |
| 11 | Free | නොමිලේ |
| 12 | Free of Charge | නොමිලේ |
| 13 | To List | දැන්වීම් පළ කිරීමට |
| 14 | No listing fees, no commission | දැන්වීම් ගාස්තු නැත, කොමිස් නැත |
| 15 | Houses & apartments for rent by area | ප්‍රදේශය අනුව කුලියට ඇති නිවාස සහ මහල් නිවාස |
| 16 | Browse live rentals in the towns renters search most. | කුලීකරුවන් වැඩිපුරම සොයන නගරවල දැනට ඇති කුලී නිවාස බලන්න. |
| 17 | Rentals in {area} | {area} කුලී නිවාස |
| 18 | {n} rental | කුලී නිවාස {n} |
| 19 | {n} rentals | කුලී නිවාස {n} |
| 20 | See all areas → | සියලු ප්‍රදේශ බලන්න → |
| 21 | Why Easy Rent | ඇයි Easy Rent |
| 22 | We Solve What Others <g>Ignore</g> | අන් අය <g>නොසලකා හරින</g> දේ අපි විසඳනවා |
| 23 | Renting in Sri Lanka has unique challenges. We built every feature to tackle them head-on. | ශ්‍රී ලංකාවේ නිවසක් කුලියට ගැනීමේදී වෙනම ගැටලු තියෙනවා. ඒවාට කෙලින්ම විසඳුම් දෙන්නයි අපි සෑම පහසුකමක්ම නිර්මාණය කළේ. |
| 24 | Renting in Sri Lanka has unique challenges. We built every feature to tackle them head-on — and made the whole thing 100% free of charge. | ශ්‍රී ලංකාවේ නිවසක් කුලියට ගැනීමේදී වෙනම ගැටලු තියෙනවා. ඒවාට කෙලින්ම විසඳුම් දෙන්නයි අපි සෑම පහසුකමක්ම නිර්මාණය කළේ — ඒ සියල්ලම 100%ක්ම නොමිලේ. |
| 25 | Reviewed Listings | පරීක්ෂා කළ දැන්වීම් |
| 26 | Contact numbers are verified by WhatsApp, and we review listings and remove those that break our rules. Always view a property before paying anything. | දුරකථන අංක WhatsApp හරහා තහවුරු කරනවා. දැන්වීම් අපි පරීක්ෂා කර, නීති කඩන ඒවා ඉවත් කරනවා. කිසිම මුදලක් ගෙවීමට පෙර නිවස ගිහින් බලන්න. |
| 27 | Reviewed | පරීක්ෂා කළ |
| 28 | Power Resilience Filters | විදුලි බැකප් පෙරහන් |
| 29 | Filter by generator, solar, UPS, or utility only. Find properties that match your power needs — crucial for Sri Lanka. | ජෙනරේටර්, සූර්ය බලය, UPS හෝ සාමාන්‍ය විදුලිය පමණක් ලෙස පෙරන්න. ඔබේ විදුලි අවශ්‍යතාවට ගැළපෙන නිවසක් සොයාගන්න — ලංකාවේදී මෙය ඉතා වැදගත්. |
| 30 | Sri Lanka Specific | ලංකාවට විශේෂිත |
| 31 | Water Source Info | ජල ප්‍රභවය පිළිබඳ තොරතුරු |
| 32 | Know the water source before you commit — mains, tank, borehole. Essential transparency for long-term rentals. | තීරණය කිරීමට පෙර ජලය ලැබෙන්නේ කොහෙන්ද කියා දැනගන්න — නළ ජලය, ටැංකිය හෝ නළ ළිඳ. දිගුකාලීන කුලියකට අත්‍යවශ්‍ය විනිවිදභාවයක්. |
| 33 | Full Transparency | පූර්ණ විනිවිදභාවය |
| 34 | Fiber Internet Ready | ෆයිබර් අන්තර්ජාලය සහිත |
| 35 | Filter by fiber availability and ISP options per property. Remain connected seamlessly — perfect for remote workers. | එක් එක් නිවසට ෆයිබර් සම්බන්ධතාව සහ ලබාගත හැකි සේවා සපයන්නන් අනුව පෙරන්න. බාධාවකින් තොරව සම්බන්ධව සිටින්න — නිවසේ සිට වැඩ කරන අයට ඉතා සුදුසුයි. |
| 36 | Work From Home | නිවසේ සිට වැඩ |
| 37 | Hyper-Local Focus | දේශීය අවශ්‍යතාවලට මුල්තැන |
| 38 | Built from the ground up for the Sri Lankan rental market. Every filter, every field, every feature designed locally. | ශ්‍රී ලංකාවේ කුලී නිවාස වෙළඳපොළ සඳහාම මුල සිටම නිර්මාණය කළා. සෑම පෙරහනක්ම, සෑම තොරතුරක්ම, සෑම පහසුකමක්ම මෙරටට ගැළපෙන ලෙස සැලසුම් කළා. |
| 39 | Built for SL | ලංකාව වෙනුවෙන් |
| 40 | Direct Contact | කෙලින්ම සම්බන්ධ වන්න |
| 41 | Contact landlords directly via call or WhatsApp. No booking fees, and every contact number is verified. | ඇමතුමකින් හෝ WhatsApp හරහා හිමිකරුවන් සමඟ කෙලින්ම කතා කරන්න. වෙන්කිරීමේ ගාස්තු නැහැ, සෑම දුරකථන අංකයක්ම තහවුරු කළ එකක්. |
| 42 | Easy to Use | භාවිතයට පහසුයි |
| 43 | Free to List, Free to Rent | දැන්වීම් පළ කිරීම නොමිලේ, කුලියට ගැනීමත් නොමිලේ |
| 44 | Browsing, viewing and contacting owners costs nothing, and listing a property is free and unlimited. Optional paid visibility is the only thing we ever charge for. | නිවාස බැලීමට හා හිමිකරුවන් අමතන්න කිසිවක් ගෙවන්න අවශ්‍ය නැහැ. දැන්වීම් පළ කිරීමත් නොමිලේ, සීමාවක් නැතිව. අප මුදල් අය කරන්නේ ඔබ කැමති නම් පමණක් ලබාගන්නා වැඩි ප්‍රචාරණයට පමණයි. |
| 45 | No Listing Fees | දැන්වීම් ගාස්තු නැත |
| 46 | Totally, 100% Free of Charge | සම්පූර්ණයෙන්ම, 100%ක්ම නොමිලේ |
| 47 | Not a trial, not a first-month offer. Browse, view and contact owners free — and list unlimited properties free, with no commission when you find a tenant. | මෙය අත්හදා බැලීමක් හෝ පළමු මාසයේ දීමනාවක් නොවේ. නිවාස බලන්න, හිමිකරුවන් අමතන්න — නොමිලේ. ඕනෑම තරම් නිවාස නොමිලේ පළ කරන්න; කුලීකරුවෙක් ලැබුණත් කොමිස් නැහැ. |
| 48 | 100% Free | 100% නොමිලේ |
| 49 | Verified Owner | තහවුරු කළ හිමිකරු |
| 50 | Verified | තහවුරු කළ |
| 51 | Call | අමතන්න |
| 52 | Talk to them directly | කෙලින්ම කතා කරන්න |
| 53 | Welcome Home! | ඔබේ නව නිවසට සාදරයෙන් පිළිගනිමු! |
| 54 | Step {n} | පියවර {n} |
| 55 | Simple Process | සරල ක්‍රමය |
| 56 | From Search to <g>Move-In</g> | සෙවීමේ සිට <g>පදිංචියට</g> |
| 57 | Three straightforward steps, no hidden fees. Searching, contacting the owner and moving in are 100% free of charge. | සරල පියවර තුනයි, සැඟවුණු ගාස්තු නැහැ. සෙවීම, හිමිකරු ඇමතීම සහ පදිංචියට යාම 100%ක්ම නොමිලේ. |
| 58 | Start Browsing Now | දැන්ම සොයන්න |
| 59 | Browse Verified Listings | තහවුරු කළ දැන්වීම් බලන්න |
| 60 | Filter by power backup (for outages), water source, and fiber internet (for remote work) — Sri Lanka-specific features that matter when choosing a home. | විදුලි බැකප් (විදුලිය ඇනහිටීම් සඳහා), ජල ප්‍රභවය සහ ෆයිබර් අන්තර්ජාලය (නිවසේ සිට වැඩට) අනුව පෙරන්න — ලංකාවේ නිවසක් තෝරද්දී වැදගත් වන කරුණු. |
| 61 | Contact the Owner | හිමිකරු අමතන්න |
| 62 | Call the owner directly or message them on WhatsApp. No sign-in and no charge — not to you, and not to them. | හිමිකරුට කෙලින්ම කතා කරන්න, නැත්නම් WhatsApp පණිවිඩයක් යවන්න. පිවිසීමක් අවශ්‍ය නැහැ, ගාස්තුවකුත් නැහැ — ඔබටත් නැහැ, ඔවුන්ටත් නැහැ. |
| 63 | Move Into Your Home | ඔබේ නිවසට පදිංචියට යන්න |
| 64 | Finalise the rental agreement and move in. We're here every step of the way — from first search to first night. | කුලී ගිවිසුම අවසන් කර පදිංචියට යන්න. පළමු සෙවීමේ සිට පළමු රාත්‍රිය දක්වා සෑම පියවරකදීම අපි ඔබ සමඟයි. |
| 65 | What It Costs | වැය වන මුදල |
| 66 | Totally, <g>100% Free of Charge</g> | සම්පූර්ණයෙන්ම, <g>100%ක්ම නොමිලේ</g> |
| 67 | Landlords list unlimited properties without paying a rupee. Renters search, view and contact owners without paying a rupee. Nobody is charged for anything. | හිමිකරුවන්ට රුපියලක්වත් නොගෙවා ඕනෑම තරම් නිවාස පළ කළ හැකියි. කුලීකරුවන්ට රුපියලක්වත් නොගෙවා නිවාස සොයා, බලා, හිමිකරුවන් ඇමතිය හැකියි. කිසිවෙකුගෙන් කිසිවකට මුදල් අය කරන්නේ නැහැ. |
| 68 | List Your Property Free | ඔබේ නිවස නොමිලේ පළ කරන්න |
| 69 | Browse Listings Free | දැන්වීම් නොමිලේ බලන්න |
| 70 | No listing fee | දැන්වීම් ගාස්තු නැත |
| 71 | Post your property without paying a rupee. Not a trial, not a first-month offer — free of charge. | රුපියලක්වත් නොගෙවා ඔබේ නිවස පළ කරන්න. අත්හදා බැලීමක් හෝ පළමු මාසයේ දීමනාවක් නොවේ — සම්පූර්ණයෙන්ම නොමිලේ. |
| 72 | No commission | කොමිස් නැත |
| 73 | Find a tenant and keep every rupee of the rent. We take no cut, ever, at any point. | කුලීකරුවෙක් සොයාගෙන කුලියේ සෑම රුපියලක්ම ඔබටම තබාගන්න. අපි කිසිම අවස්ථාවක කිසිම කොටසක් ගන්නේ නැහැ. |
| 74 | No limits | සීමා නැත |
| 75 | List one property or fifty. Unlimited active listings, still 100% free of charge. | එක නිවසක් හෝ පනහක් පළ කරන්න. ඕනෑම තරම් සක්‍රිය දැන්වීම් — තවමත් 100%ක්ම නොමිලේ. |
| 76 | Nothing for renters either | කුලීකරුවන්ටත් ගාස්තු නැත |
| 77 | Search, filter, view full details and call or WhatsApp the owner — free, without even an account. | සොයන්න, පෙරන්න, සියලු විස්තර බලන්න, හිමිකරුට කතා කරන්න හෝ WhatsApp කරන්න — නොමිලේ, ගිණුමක්වත් අවශ්‍ය නැතිව. |
| 78 | Simple Pricing | සරල මිල ගණන් |
| 79 | Listing Is Always <g>Free of Charge</g> | දැන්වීම් පළ කිරීම සැමවිටම <g>නොමිලේ</g> |
| 80 | Unlimited listings cost nothing, on every plan. Pay only if you want more visibility, faster results, or included Boosts — never to publish. | සෑම සැලසුමකම ඕනෑම තරම් දැන්වීම් නොමිලේ. ගෙවන්නේ වැඩි ප්‍රචාරණයක්, ඉක්මන් ප්‍රතිඵල හෝ ඇතුළත් Boosts අවශ්‍ය නම් පමණයි — පළ කිරීමට කිසිදා නොවේ. |
| 81 | For Renters | කුලීකරුවන් සඳහා |
| 82 | For Landlords | හිමිකරුවන් සඳහා |
| 83 | Add-ons & Bundles | අමතර සේවා සහ පැකේජ |
| 84 | Paid visibility add-ons | ගෙවා ලබාගන්නා ප්‍රචාරණ සේවා |
| 85 | Bundles | පැකේජ |
| 86 | forever | සැමදාම |
| 87 | Everything you need to find a home | නිවසක් සොයාගැනීමට ඔබට අවශ්‍ය සියල්ල |
| 88 | Browse all verified listings | සියලු තහවුරු කළ දැන්වීම් බලන්න |
| 89 | View full property details | නිවසේ සම්පූර්ණ විස්තර බලන්න |
| 90 | Contact landlords directly | හිමිකරුවන් කෙලින්ම අමතන්න |
| 91 | Up to 3 saved alerts | සුරැකි දැනුම්දීම් 3ක් දක්වා |
| 92 | Get Started Free | නොමිලේ අරඹන්න |
| 93 | For serious renters who want an edge | ඉක්මනින් හොඳ නිවසක් සොයන කුලීකරුවන් සඳහා |
| 94 | Everything in Free | නොමිලේ සැලසුමේ සියල්ල |
| 95 | Early access to new listings (24h head start) | නව දැන්වීම් කලින්ම බලන්න (පැය 24ක් කලින්) |
| 96 | Unlimited saved alerts | අසීමිත සුරැකි දැනුම්දීම් |
| 97 | Exclusive listings first | විශේෂ දැන්වීම් මුලින්ම |
| 98 | Upgrade to Premium | Premium වෙත මාරු වන්න |
| 99 | Unlimited active listings | අසීමිත සක්‍රිය දැන්වීම් |
| 100 | Phone & WhatsApp on listing | දැන්වීමේ දුරකථන හා WhatsApp |
| 101 | List on Easy Rent | Easy Rent හි පළ කරන්න |
| 102 | 1 free Boost per month | මසකට නොමිලේ Boost 1ක් |
| 103 | Higher visibility | වැඩි ප්‍රචාරණයක් |
| 104 | Renewal reminders | අලුත් කිරීමේ සිහිකැඳවීම් |
| 105 | 3 free Boosts per month | මසකට නොමිලේ Boosts 3ක් |
| 106 | Featured priority | Featured ප්‍රමුඛතාව |
| 107 | Listing performance | දැන්වීමේ ප්‍රතිඵල |
| 108 | Faster approval | ඉක්මන් අනුමැතිය |
| 109 | Custom profile URL | ඔබටම වෙන් වූ පැතිකඩ ලිපිනය |
| 110 | 6 free Boosts per month | මසකට නොමිලේ Boosts 6ක් |
| 111 | Agency badge | ආයතන ලාංඡනය |
| 112 | Team support | කණ්ඩායම් සහාය |
| 113 | Bulk renewals | එකවර අලුත් කිරීම් |
| 114 | Priority support | ප්‍රමුඛ සහාය |
| 115 | per 7 days | දින 7කට |
| 116 | Improved ranking and exposure | සෙවුම්වල ඉහළ ස්ථානයක් සහ වැඩි ප්‍රචාරණයක් |
| 117 | Top placement in search | සෙවුම් ප්‍රතිඵලවල ඉහළින්ම |
| 118 | Urgent badge for quick action | ඉක්මන් ප්‍රතිචාර සඳහා Urgent ලාංඡනය |
| 119 | Boost + Urgent (7 days each) | Boost + Urgent (එක එකක් දින 7) |
| 120 | Featured + Urgent (7 days each) | Featured + Urgent (එක එකක් දින 7) |
| 121 | Starter 30 days + 1 Boost | Starter දින 30 + Boost 1 |
| 122 | List Your Property With <g>Easy Rent</g> | <g>Easy Rent</g> හි ඔබේ නිවස පළ කරන්න |
| 123 | Post unlimited properties free. Need more visibility? Boost from LKR 250. | ඕනෑම තරම් නිවාස නොමිලේ පළ කරන්න. තවත් ප්‍රචාරණයක් අවශ්‍යද? LKR 250 සිට Boost කරන්න. |
| 124 | Post unlimited properties, totally free of charge. No listing fee, no commission, no subscription. | ඕනෑම තරම් නිවාස සම්පූර්ණයෙන්ම නොමිලේ පළ කරන්න. දැන්වීම් ගාස්තු නැහැ, කොමිස් නැහැ, මාසික ගාස්තු නැහැ. |
| 125 | Direct Tenant Contact | කුලීකරුවන් ඔබව කෙලින්ම අමතයි |
| 126 | Your contact numbers are shown on listings. Tenants call or WhatsApp you directly. | ඔබේ දුරකථන අංක දැන්වීමේ පෙන්වනවා. කුලීකරුවන් ඔබට කෙලින්ම කතා කරයි, නැත්නම් WhatsApp කරයි. |
| 127 | Ops Verification | අපේ කණ්ඩායමේ පරීක්ෂාව |
| 128 | Our team reviews your listing and verifies your contact number before it goes live. You handle tenant contact directly. | දැන්වීම පළ වීමට පෙර අපේ කණ්ඩායම එය පරීක්ෂා කර, ඔබේ දුරකථන අංකය තහවුරු කරනවා. කුලීකරුවන් සමඟ කතාබහ ඔබම කෙලින්ම කරනවා. |
| 129 | See How It’s Doing | දැන්වීමේ ප්‍රගතිය බලන්න |
| 130 | Every listing shows a 30-day view graph and a 7-day total — on every plan, including free. Counts start the day you publish. Rent comparisons and contact stats come with the paid plans. | සෑම දැන්වීමකටම දින 30ක නැරඹුම් ප්‍රස්තාරයක් සහ දින 7ක එකතුවක් පෙන්වනවා — නොමිලේ සැලසුම ඇතුළුව සෑම සැලසුමකම. ගණන් කිරීම ආරම්භ වන්නේ ඔබ පළ කරන දිනයේ සිටයි. කුලී සංසන්දන සහ ඇමතුම් සංඛ්‍යාලේඛන ගෙවන සැලසුම් සමඟ ලැබෙනවා. |
| 131 | Every listing shows a 30-day view graph and a 7-day total — on every plan, including free. Counts start the day you publish. | සෑම දැන්වීමකටම දින 30ක නැරඹුම් ප්‍රස්තාරයක් සහ දින 7ක එකතුවක් පෙන්වනවා — නොමිලේ සැලසුම ඇතුළුව සෑම සැලසුමකම. ගණන් කිරීම ආරම්භ වන්නේ ඔබ පළ කරන දිනයේ සිටයි. |
| 132 | Learn More & Get Started | වැඩි විස්තර දැනගෙන අරඹන්න |
| 133 | Start Listing — Free of Charge | දැන්වීමක් පළ කරන්න — නොමිලේ |
| 134 | WhatsApp us 6 photos — we list it for you | ඡායාරූප 6ක් අපට WhatsApp කරන්න — දැන්වීම අපි පළ කරන්නම් |
| 135 | WhatsApp us — we list it for you | අපට WhatsApp කරන්න — දැන්වීම අපි පළ කරන්නම් |
| 136 | Real Stories | සැබෑ අත්දැකීම් |
| 137 | Renters Who Found Their <g>Perfect Home</g> | <g>ගැළපෙන නිවස</g> සොයාගත් කුලීකරුවන් |
| 138 | Renters who found a home through Easy Rent, in their own words. | Easy Rent හරහා නිවසක් සොයාගත් කුලීකරුවන්, ඔවුන්ගේම වචනවලින්. |
| 139 | Founding Programme | ආරම්භක වැඩසටහන |
| 140 | Be a <g>Founding Landlord</g> | <g>ආරම්භක හිමිකරුවෙක්</g> වන්න |
| 141 | We're building Sri Lanka's most trusted rental marketplace — and we're starting honestly: no fake counts, no fake reviews, and no charges. Checked homes, direct contact, 100% free of charge. Join at the start and help set the standard. | අපි ශ්‍රී ලංකාවේ වඩාත්ම විශ්වාසදායක කුලී නිවාස වෙළඳපොළ ගොඩනඟනවා — ඒත් අවංකවම: ව්‍යාජ සංඛ්‍යා නැහැ, ව්‍යාජ සමාලෝචන නැහැ, ගාස්තු නැහැ. පරීක්ෂා කළ නිවාස, කෙලින්ම සම්බන්ධතා, 100%ක්ම නොමිලේ. මුල සිටම එක්වී ප්‍රමිතිය සකසන්න අපට උදව් කරන්න. |
| 142 | Have a property to rent? We'll help you create your first listing — send us your photos and we'll handle the rest, free of charge. | කුලියට දෙන්න නිවසක් තියෙනවද? ඔබේ පළමු දැන්වීම සකසන්න අපි උදව් කරන්නම් — ඡායාරූප එවන්න, ඉතිරි සියල්ල අපි නොමිලේ බලාගන්නම්. |
| 143 | WhatsApp us your photos | ඡායාරූප අපට WhatsApp කරන්න |
| 144 | List your property free | ඔබේ නිවස නොමිලේ පළ කරන්න |
| 145 | Listing your property costs nothing — no listing fee, no subscription, and no commission when you find a tenant. Unlimited properties, all free. | ඔබේ නිවස පළ කිරීමට කිසිවක් ගෙවන්න අවශ්‍ය නැහැ — දැන්වීම් ගාස්තු නැහැ, මාසික ගාස්තු නැහැ, කුලීකරුවෙක් ලැබුණත් කොමිස් නැහැ. ඕනෑම තරම් නිවාස, සියල්ල නොමිලේ. |
| 146 | Checked, and we show our work | පරීක්ෂා කළා — පරීක්ෂා කළ දේ අපි පෙන්වනවා |
| 147 | We verify contact numbers and review listings before they go live — and each listing shows you exactly what was checked. | දැන්වීම් පළ වීමට පෙර අපි දුරකථන අංක තහවුරු කර දැන්වීම් පරීක්ෂා කරනවා — පරීක්ෂා කළේ මොනවාද කියා සෑම දැන්වීමකම පැහැදිලිව පෙන්වනවා. |
| 148 | Direct to your phone | කෙලින්ම ඔබේ දුරකථනයට |
| 149 | Tenants reach you directly by phone or WhatsApp, with no booking fees. | කුලීකරුවන් ඇමතුමකින් හෝ WhatsApp හරහා ඔබව කෙලින්ම සම්බන්ධ කරගන්නවා — වෙන්කිරීමේ ගාස්තු නැහැ. |

### Browse, search, filters, listing cards (`lib/i18n/si/listings.ts`, 318)

| # | English | සිංහල |
|---|---|---|
| 1 | Houses & Apartments for Rent in Sri Lanka | ශ්‍රී ලංකාවේ කුලියට ඇති නිවාස සහ මහල් නිවාස |
| 2 | Verified contact numbers, owners and agents. | තහවුරු කළ දුරකථන අංක — හිමිකරුවන් සහ නියෝජිතයන්. |
| 3 | Filter by power backup, water source, fibre and deposit months. | විදුලි බැකප්, ජල ප්‍රභවය, ෆයිබර් සහ තැන්පතු මාස ගණන අනුව පෙරන්න. |
| 4 | Post a request | ඉල්ලීමක් පළ කරන්න |
| 5 | <b>{n}</b> listing | දැන්වීම් <b>{n}</b> |
| 6 | <b>{n}</b> listings | දැන්වීම් <b>{n}</b> |
| 7 | {n} listing | දැන්වීම් {n} |
| 8 | {n} listings | දැන්වීම් {n} |
| 9 | Showing {n} listing | දැන්වීම් {n}ක් පෙන්වයි |
| 10 | Showing {n} listings | දැන්වීම් {n}ක් පෙන්වයි |
| 11 | Loading more listings… | තවත් දැන්වීම් පූරණය වෙමින්… |
| 12 | No more listings to load | තවත් දැන්වීම් නැත |
| 13 | Map View Coming Soon | සිතියම් දසුන ළඟදීම |
| 14 | We're working on an interactive map to help you explore properties by location. | ස්ථානය අනුව නිවාස සොයාගන්න උදව් වන අන්තර්ක්‍රියාකාරී සිතියමක් අපි සකසමින් සිටිනවා. |
| 15 | No listings found for “{q}” | “{q}” සඳහා දැන්වීම් හමු නොවුණා |
| 16 | Browse all | සියල්ල බලන්න |
| 17 | No listings found | දැන්වීම් හමු නොවුණා |
| 18 | No listings found. | දැන්වීම් හමු නොවුණා. |
| 19 | Try a different search term, or browse all listings. | වෙනත් වචනයකින් සොයන්න, නැත්නම් සියලු දැන්වීම් බලන්න. |
| 20 | Try adjusting your filters to find more properties. | තවත් නිවාස සොයාගැනීමට ඔබේ පෙරහන් වෙනස් කර බලන්න. |
| 21 | Try adjusting your filters or check back later. | පෙරහන් වෙනස් කර බලන්න, නැත්නම් පසුව නැවත පරීක්ෂා කරන්න. |
| 22 | Clear All Filters | සියලු පෙරහන් ඉවත් කරන්න |
| 23 | Own a property in {city}? | {city} ප්‍රදේශයේ ඔබට නිවසක් තියෙනවද? |
| 24 | Own a property in Sri Lanka? | ශ්‍රී ලංකාවේ ඔබට නිවසක් තියෙනවද? |
| 25 | Be the first to list it here — free, verified, and tenants contact you directly. | මෙහි මුලින්ම පළ කරන්නා ඔබ වන්න — නොමිලේ, තහවුරු කළ, කුලීකරුවන් ඔබව කෙලින්ම අමතයි. |
| 26 | List it in 60 seconds | තත්පර 60කින් පළ කරන්න |
| 27 | Photo cards | ඡායාරූප කාඩ්පත් |
| 28 | Compact list | කෙටි ලැයිස්තුව |
| 29 | Map (coming soon) | සිතියම (ළඟදීම) |
| 30 | Listing layout | දැන්වීම් පෙන්වන ආකාරය |
| 31 | Featured | විශේෂිත |
| 32 | Hand-picked | තෝරාගත් |
| 33 | Latest | අලුත්ම |
| 34 | Featured Properties | විශේෂිත නිවාස |
| 35 | Verified Properties | තහවුරු කළ නිවාස |
| 36 | Browse Properties | නිවාස බලන්න |
| 37 | Top placement for maximum visibility | උපරිම ප්‍රචාරණය සඳහා ඉහළින්ම |
| 38 | Checked by our team before going live | පළ කිරීමට පෙර අපේ කණ්ඩායම පරීක්ෂා කළ |
| 39 | Explore available rentals across Sri Lanka | ලංකාව පුරා කුලියට ඇති නිවාස බලන්න |
| 40 | View All Listings | සියලු දැන්වීම් බලන්න |
| 41 | Similar Listings | සමාන දැන්වීම් |
| 42 | {n} view | නැරඹුම් {n} |
| 43 | {n} views | නැරඹුම් {n} |
| 44 | Agency | ආයතනය |
| 45 | Boosted | ප්‍රවර්ධිත |
| 46 | Urgent | හදිසි |
| 47 | Visited | ගොස් බැලූ |
| 48 | {n} bed | කාමර {n} |
| 49 | {n} bath | නාන කාමර {n} |
| 50 | Fiber | ෆයිබර් |
| 51 | Temporary | තාවකාලික |
| 52 | Key money: LKR {amount} | අත්තිකාරම් මුදල: LKR {amount} |
| 53 | Deposit: {n} mo | තැන්පතුව: මාස {n} |
| 54 | Verified listing | තහවුරු කළ දැන්වීම |
| 55 | Verified landlord | තහවුරු කළ හිමිකරු |
| 56 | WhatsApp verified | WhatsApp තහවුරු කළ |
| 57 | Verified number | තහවුරු කළ අංකය |
| 58 | No photos uploaded for this property yet | මෙම නිවසට තවම ඡායාරූප එක් කර නැත |
| 59 | Price on request | මිල විමසන්න |
| 60 | Negotiable | සාකච්ඡා කළ හැක |
| 61 | Price negotiable | මිල සාකච්ඡා කළ හැක |
| 62 | by {name} | {name} විසින් |
| 63 | From {name} | {name} වෙතින් |
| 64 | Mains water | නළ ජලය |
| 65 | Tank water | ටැංකි ජලය |
| 66 | Borehole | නළ ළිඳ |
| 67 | Mains + tank | නළ ජලය + ටැංකිය |
| 68 | Mains + borehole | නළ ජලය + නළ ළිඳ |
| 69 | Generator | ජෙනරේටරය |
| 70 | Solar | සූර්ය බලය |
| 71 | Generator + solar | ජෙනරේටරය + සූර්ය බලය |
| 72 | Pending — this listing is awaiting approval | අනුමැතිය බලාපොරොත්තුවෙන් — මෙම දැන්වීම තවම අනුමත කර නැත |
| 73 | Rented — this property has been rented | කුලියට දී ඇත — මෙම නිවස දැනටමත් කුලියට දී ඇත |
| 74 | Archived — this listing has been archived | සංරක්ෂිතයි — මෙම දැන්වීම ඉවත් කර ඇත |
| 75 | Rejected — this listing was rejected | ප්‍රතික්ෂේපිතයි — මෙම දැන්වීම ප්‍රතික්ෂේප කළා |
| 76 | Expired — this listing has expired | කල් ඉකුත්ව ඇත — මෙම දැන්වීමේ කාලය අවසන් |
| 77 | This listing is not live | මෙම දැන්වීම දැනට පළ වී නැත |
| 78 | Rejection Reason: | ප්‍රතික්ෂේප කිරීමට හේතුව: |
| 79 | More houses & apartments for rent in {area} | {area} ප්‍රදේශයේ කුලියට ඇති තවත් නිවාස |
| 80 | Publisher Information | පළ කළ අයගේ තොරතුරු |
| 81 | From {name} — listed via the Easy Rent WhatsApp concierge | {name} වෙතින් — Easy Rent WhatsApp සේවාව හරහා පළ කළා |
| 82 | Description | විස්තරය |
| 83 | Property Details | නිවසේ විස්තර |
| 84 | Type | වර්ගය |
| 85 | {n} bedrooms | නිදන කාමර {n} |
| 86 | 1 bedroom | නිදන කාමර 1 |
| 87 | 4+ bedrooms | නිදන කාමර 4+ |
| 88 | {n} bathrooms | නාන කාමර {n} |
| 89 | 1 bathroom | නාන කාමර 1 |
| 90 | Floor area: {n} sq ft | බිම් ප්‍රමාණය: වර්ග අඩි {n} |
| 91 | Sri Lanka-Specific Features | ලංකාවට වැදගත් පහසුකම් |
| 92 | Power Backup | විදුලි බැකප් |
| 93 | Water Source | ජල ප්‍රභවය |
| 94 | {n} L tank | ලීටර් {n} ටැංකිය |
| 95 | Fiber Internet Available | ෆයිබර් අන්තර්ජාලය ඇත |
| 96 | AC Units | වායුසමීකරණ යන්ත්‍ර |
| 97 | Fans | විදුලි පංකා |
| 98 | Ventilation | වාතාශ්‍රය |
| 99 | Safety & Security | ආරක්ෂාව |
| 100 | Gated Community | ආරක්ෂිත නිවාස සංකීර්ණය |
| 101 | Security Guard | ආරක්ෂක නිලධාරියා |
| 102 | Burglar Bars | ආරක්ෂක ග්‍රිල් |
| 103 | Verified Property | තහවුරු කළ නිවස |
| 104 | Verified on | තහවුරු කළ දිනය |
| 105 | Property visited on | නිවස බැලූ දිනය |
| 106 | Pricing | මිල |
| 107 | Deposit: {n} months | තැන්පතුව: මාස {n} |
| 108 | Deposit: {n} months (LKR {amount}) | තැන්පතුව: මාස {n} (LKR {amount}) |
| 109 | Utilities included | විදුලි/ජල බිල් ඇතුළත් |
| 110 | Service charge: LKR {amount}/month | සේවා ගාස්තුව: LKR {amount}/මසකට |
| 111 | Notice period: {n} days | දැනුම්දීමේ කාලය: දින {n} |
| 112 | Temporary rental only | තාවකාලික කුලියට පමණි |
| 113 | Temporary Rental Only | තාවකාලික කුලියට පමණි |
| 114 | A shorter-duration listing, still within the platform's normal mid-to-long-term lease terms. Does not change deposit or notice-period requirements. | කෙටි කාලයකට දෙන දැන්වීමක් — නමුත් තවමත් වේදිකාවේ සාමාන්‍ය මධ්‍ය/දිගු කාලීන කුලී කොන්දේසි තුළමයි. තැන්පතුව හෝ දැනුම්දීමේ කාලය වෙනස් නොවේ. |
| 115 | Contact Publisher | පළ කළ අය අමතන්න |
| 116 | Contact Owner | හිමිකරු අමතන්න |
| 117 | Publisher | පළ කළ අය |
| 118 | No contact numbers available for this listing. | මෙම දැන්වීමට දුරකථන අංක නැත. |
| 119 | <b>Never pay an advance or deposit before you have viewed the property</b> and checked who owns it. Easy Rent does not inspect properties or take payments. | <b>නිවස ගිහින් බලා, එහි හිමිකරු කවුදැයි තහවුරු කරගන්නා තුරු කිසිදු අත්තිකාරමක් හෝ තැන්පතුවක් ගෙවන්න එපා.</b> Easy Rent නිවාස පරීක්ෂා කරන්නේවත්, මුදල් භාරගන්නේවත් නැහැ. |
| 120 | Renting safely | ආරක්ෂිතව කුලියට ගැනීම |
| 121 | This listing is awaiting approval. | මෙම දැන්වීම අනුමැතිය බලාපොරොත්තුවෙන්. |
| 122 | This property has been rented. | මෙම නිවස දැනටමත් කුලියට දී ඇත. |
| 123 | This listing has expired. | මෙම දැන්වීමේ කාලය අවසන්. |
| 124 | This listing is not live. | මෙම දැන්වීම දැනට පළ වී නැත. |
| 125 | Views | නැරඹුම් |
| 126 | Website views | වෙබ් අඩවියේ නැරඹුම් |
| 127 | Facebook views | Facebook නැරඹුම් |
| 128 | Instagram views | Instagram නැරඹුම් |
| 129 | TikTok views | TikTok නැරඹුම් |
| 130 | Facebook Group views | Facebook සමූහ නැරඹුම් |
| 131 | Also listed by 1 other agent | තවත් නියෝජිතයෙක් ද මෙය පළ කර ඇත |
| 132 | Also listed by {n} other agents | තවත් නියෝජිතයන් {n} දෙනෙක් ද මෙය පළ කර ඇත |
| 133 | This property appears to have more than one listing. Compare terms before you call — Easy Rent never takes a commission from any of them. | මෙම නිවසට දැන්වීම් කිහිපයක් ඇති බව පෙනේ. අමතන්න කලින් කොන්දේසි සසඳන්න — Easy Rent කිසිවෙකුගෙන් කොමිස් ගන්නේ නැහැ. |
| 134 | Another agent | වෙනත් නියෝජිතයෙක් |
| 135 | Fee paid by: {payer} | ගාස්තුව ගෙවන්නේ: {payer} |
| 136 | Fee not disclosed | ගාස්තුව සඳහන් කර නැත |
| 137 | Share: | බෙදාගන්න: |
| 138 | Copied! | පිටපත් කළා! |
| 139 | Copy Link | සබැඳිය පිටපත් කරන්න |
| 140 | More | තවත් |
| 141 | Previous image | පෙර ඡායාරූපය |
| 142 | Next image | ඊළඟ ඡායාරූපය |
| 143 | Show image {n} | {n} වන ඡායාරූපය පෙන්වන්න |
| 144 | Back to {page} | {page} වෙත ආපසු |
| 145 | Search by location, property type, features… | ස්ථානය, නිවාස වර්ගය හෝ පහසුකම් අනුව සොයන්න… |
| 146 | Search city or area | නගරය හෝ ප්‍රදේශය සොයන්න |
| 147 | City | නගරය |
| 148 | District | දිස්ත්‍රික්කය |
| 149 | Listing | දැන්වීම |
| 150 | Searching… | සොයමින්… |
| 151 | No results for “<q>{q}</q>” | “<q>{q}</q>” සඳහා ප්‍රතිඵල නැත |
| 152 | Click to show all listings | සියලු දැන්වීම් බැලීමට ඔබන්න |
| 153 | Save this search | මෙම සෙවුම සුරකින්න |
| 154 | Save search alert | සෙවුම් දැනුම්දීම සුරකින්න |
| 155 | Get notified when new listings match your current filters. | ඔබේ පෙරහන්වලට ගැළපෙන නව දැන්වීම් එන විට දැනුම්දීමක් ලබාගන්න. |
| 156 | Save your current search to get alerts for new listings. Add filters above for better results. | නව දැන්වීම් ගැන දැනුම්දීම් ලබාගැනීමට මෙම සෙවුම සුරකින්න. වඩා හොඳ ප්‍රතිඵල සඳහා ඉහළින් පෙරහන් එක් කරන්න. |
| 157 | Name | නම |
| 158 | Failed to save search | සෙවුම සුරැකීමට නොහැකි විය |
| 159 | e.g. Colombo 2-bed under 50k | උදා: Colombo කාමර 2, 50k ට අඩු |
| 160 | Filters | පෙරහන් |
| 161 | Filters: | පෙරහන්: |
| 162 | Filter Listings | දැන්වීම් පෙරන්න |
| 163 | Filter listings | දැන්වීම් පෙරන්න |
| 164 | Close filters | පෙරහන් වසන්න |
| 165 | {n} active | {n}ක් සක්‍රියයි |
| 166 | Clear All | සියල්ල ඉවත් කරන්න |
| 167 | Clear all | සියල්ල ඉවත් කරන්න |
| 168 | Clear | ඉවත් කරන්න |
| 169 | Apply Filters | පෙරහන් යොදන්න |
| 170 | Show Less Filters | පෙරහන් අඩුවෙන් පෙන්වන්න |
| 171 | Show More Filters ({n}) | තවත් පෙරහන් ({n}) |
| 172 | Search: {value} | සෙවුම: {value} |
| 173 | City: {value} | නගරය: {value} |
| 174 | District: {value} | දිස්ත්‍රික්කය: {value} |
| 175 | Min: LKR {amount} | අවම: LKR {amount} |
| 176 | Max: LKR {amount} | උපරිම: LKR {amount} |
| 177 | Min area: {n} sq ft | අවම බිම් ප්‍රමාණය: වර්ග අඩි {n} |
| 178 | Max area: {n} sq ft | උපරිම බිම් ප්‍රමාණය: වර්ග අඩි {n} |
| 179 | Max deposit: {n} months | උපරිම තැන්පතුව: මාස {n} |
| 180 | Max service charge: LKR {amount} | උපරිම සේවා ගාස්තුව: LKR {amount} |
| 181 | Power: {value} | විදුලිය: {value} |
| 182 | Water: {value} | ජලය: {value} |
| 183 | Min tank: {n} L | අවම ටැංකිය: ලීටර් {n} |
| 184 | ISP: {value} | සේවා සපයන්නා: {value} |
| 185 | Min AC: {n}+ | අවම AC: {n}+ |
| 186 | Min fans: {n}+ | අවම පංකා: {n}+ |
| 187 | Ventilation: {value} | වාතාශ්‍රය: {value} |
| 188 | Parking: {n}+ spaces | වාහන නැවැත්වීම: ඉඩ {n}+ |
| 189 | Max notice: {n} days | උපරිම දැනුම්දීම: දින {n} |
| 190 | Within {n} km | කි.මී. {n}ක් ඇතුළත |
| 191 | Fiber Internet | ෆයිබර් අන්තර්ජාලය |
| 192 | Utilities Included | විදුලි/ජල බිල් ඇතුළත් |
| 193 | Parking | වාහන නැවැත්වීම |
| 194 | Pets Allowed | සුරතල් සතුන්ට ඉඩ ඇත |
| 195 | Verified Only | තහවුරු කළ ඒවා පමණි |
| 196 | Visited Only | ගොස් බැලූ ඒවා පමණි |
| 197 | Newest First | අලුත්ම ඒවා මුලින් |
| 198 | Oldest First | පැරණිම ඒවා මුලින් |
| 199 | Price: Low to High | මිල: අඩු සිට වැඩි |
| 200 | Price: High to Low | මිල: වැඩි සිට අඩු |
| 201 | Area: Largest | ප්‍රමාණය: විශාලම |
| 202 | Area: Smallest | ප්‍රමාණය: කුඩාම |
| 203 | Bedrooms: Most | කාමර: වැඩිම |
| 204 | Bedrooms: Least | කාමර: අඩුම |
| 205 | Sort: {value} | අනුපිළිවෙළ: {value} |
| 206 | Remove filter: {label} | පෙරහන ඉවත් කරන්න: {label} |
| 207 | Search by title, address, description… | මාතෘකාව, ලිපිනය හෝ විස්තරය අනුව සොයන්න… |
| 208 | Search across title, address, and description | මාතෘකාව, ලිපිනය සහ විස්තරය තුළ සොයයි |
| 209 | Any City | ඕනෑම නගරයක් |
| 210 | Not listed? Filter by district instead. | ලැයිස්තුවේ නැද්ද? ඒ වෙනුවට දිස්ත්‍රික්කය අනුව පෙරන්න. |
| 211 | Any District | ඕනෑම දිස්ත්‍රික්කයක් |
| 212 | Search within radius | අරය තුළ සොයන්න |
| 213 | Any distance | ඕනෑම දුරක් |
| 214 | Within 1 km | කි.මී. 1ක් ඇතුළත |
| 215 | Within 5 km | කි.මී. 5ක් ඇතුළත |
| 216 | Within 10 km | කි.මී. 10ක් ඇතුළත |
| 217 | Within 25 km | කි.මී. 25ක් ඇතුළත |
| 218 | Requires location coordinates | ස්ථාන ඛණ්ඩාංක අවශ්‍යයි |
| 219 | Property Type | නිවාස වර්ගය |
| 220 | Any Type | ඕනෑම වර්ගයක් |
| 221 | House | නිවස |
| 222 | Apartment | මහල් නිවාසය |
| 223 | Room | කාමරය |
| 224 | Villa | විලා |
| 225 | Townhouse | ටවුන්හවුස් |
| 226 | Bedrooms | නිදන කාමර |
| 227 | Any | ඕනෑම |
| 228 | Bathrooms | නාන කාමර |
| 229 | Min Area (sq ft) | අවම බිම් ප්‍රමාණය (වර්ග අඩි) |
| 230 | Max Area (sq ft) | උපරිම බිම් ප්‍රමාණය (වර්ග අඩි) |
| 231 | Min Rent (LKR/month) | අවම කුලිය (LKR/මසකට) |
| 232 | Minimum monthly rent | අවම මාසික කුලිය |
| 233 | Max Rent (LKR/month) | උපරිම කුලිය (LKR/මසකට) |
| 234 | Max Deposit (months) | උපරිම තැන්පතුව (මාස) |
| 235 | 3 months or less | මාස 3 හෝ අඩු |
| 236 | 4 months or less | මාස 4 හෝ අඩු |
| 237 | 5 months or less | මාස 5 හෝ අඩු |
| 238 | 6 months or less | මාස 6 හෝ අඩු |
| 239 | Maximum deposit requirement | ඉල්ලන උපරිම තැන්පතුව |
| 240 | Show only listings with utilities included in rent | විදුලි/ජල බිල් කුලියට ඇතුළත් දැන්වීම් පමණක් පෙන්වන්න |
| 241 | Max Service Charge (LKR/month) | උපරිම සේවා ගාස්තුව (LKR/මසකට) |
| 242 | Common for apartments | මහල් නිවාසවල සුලභයි |
| 243 | Essential in Sri Lanka — filter by generator, solar, or UPS for properties that remain powered during outages. | ලංකාවේ අත්‍යවශ්‍යයි — විදුලිය ඇනහිටින විටත් විදුලිය ලැබෙන නිවාස සඳහා ජෙනරේටර්, සූර්ය බලය හෝ UPS අනුව පෙරන්න. |
| 244 | Generator + Solar | ජෙනරේටරය + සූර්ය බලය |
| 245 | None | නැත |
| 246 | Mains Only | නළ ජලය පමණි |
| 247 | Tank | ටැංකිය |
| 248 | Mains + Tank | නළ ජලය + ටැංකිය |
| 249 | Mains + Borehole | නළ ජලය + නළ ළිඳ |
| 250 | Min Water Tank Size (liters) | අවම ජල ටැංකි ධාරිතාව (ලීටර්) |
| 251 | Minimum water tank capacity - only relevant if water source includes tank | අවම ජල ටැංකි ධාරිතාව — ජල ප්‍රභවයට ටැංකියක් ඇතුළත් නම් පමණි |
| 252 | Filter by fiber availability — important for remote work and stable connectivity. | ෆයිබර් සම්බන්ධතාව අනුව පෙරන්න — නිවසේ සිට වැඩට සහ ස්ථාවර සම්බන්ධතාවට වැදගත්. |
| 253 | Fiber ISP | ෆයිබර් සේවා සපයන්නා |
| 254 | Any ISP | ඕනෑම සේවා සපයන්නෙක් |
| 255 | SLT Fiber | SLT ෆයිබර් |
| 256 | Dialog Fiber | Dialog ෆයිබර් |
| 257 | Hutch Fiber | Hutch ෆයිබර් |
| 258 | Other | වෙනත් |
| 259 | Specific fiber internet provider | නිශ්චිත ෆයිබර් සේවා සපයන්නා |
| 260 | Min AC Units | අවම AC ගණන |
| 261 | Min Fans | අවම පංකා ගණන |
| 262 | Ventilation Quality | වාතාශ්‍රයේ තත්ත්වය |
| 263 | Excellent | ඉතා හොඳයි |
| 264 | Good | හොඳයි |
| 265 | Fair | සාමාන්‍යයි |
| 266 | Poor | දුර්වලයි |
| 267 | CCTV Available | CCTV ඇත |
| 268 | Parking Available | වාහන නැවැත්වීමට ඉඩ ඇත |
| 269 | Min Parking Spaces | අවම වාහන නැවැත්වීමේ ඉඩ |
| 270 | Only relevant if parking is available | වාහන නැවැත්වීමට ඉඩ ඇත්නම් පමණි |
| 271 | Max Notice Period (days) | උපරිම දැනුම්දීමේ කාලය (දින) |
| 272 | 15 days or less | දින 15 හෝ අඩු |
| 273 | 30 days or less | දින 30 හෝ අඩු |
| 274 | 60 days or less | දින 60 හෝ අඩු |
| 275 | 90 days or less | දින 90 හෝ අඩු |
| 276 | Verified Listings Only | තහවුරු කළ දැන්වීම් පමණි |
| 277 | Show only verified listings | තහවුරු කළ දැන්වීම් පමණක් පෙන්වන්න |
| 278 | Visited Properties Only | ගොස් බැලූ නිවාස පමණි |
| 279 | Show only properties visited by our team | අපේ කණ්ඩායම ගොස් බැලූ නිවාස පමණක් පෙන්වන්න |
| 280 | Sort By | අනුපිළිවෙළ |
| 281 | Recommended | නිර්දේශිත |
| 282 | Area: Largest First | ප්‍රමාණය: විශාලම මුලින් |
| 283 | Area: Smallest First | ප්‍රමාණය: කුඩාම මුලින් |
| 284 | Bedrooms: Most First | කාමර: වැඩිම මුලින් |
| 285 | Bedrooms: Least First | කාමර: අඩුම මුලින් |
| 286 | Form submitted successfully! | පෝරමය සාර්ථකව යොමු කළා! |
| 287 | {field} is required — please select at least one | {field} අවශ්‍යයි — අවම වශයෙන් එකක් තෝරන්න |
| 288 | {field} is required | {field} අවශ්‍යයි |
| 289 | {field} must be at least {n} characters | {field} අවම වශයෙන් අකුරු {n}ක් විය යුතුයි |
| 290 | {field} must be at most {n} characters | {field} උපරිම වශයෙන් අකුරු {n}ක් විය යුතුයි |
| 291 | {field} format is invalid | {field} ආකෘතිය වැරදියි |
| 292 | An error occurred while submitting the form | පෝරමය යොමු කිරීමේදී දෝෂයක් ඇති විය |
| 293 | Submitting… | යොමු කරමින්… |
| 294 | Submit | යොමු කරන්න |
| 295 | Select {label} | {label} තෝරන්න |
| 296 | Rentals by Area in Sri Lanka | ශ්‍රී ලංකාවේ ප්‍රදේශ අනුව කුලී නිවාස |
| 297 | Every area below has live listings right now. Rents, deposit months and notice periods vary a lot between districts, so start where you actually want to live — then filter on the things that decide a Sri Lankan rental: power backup, water source and fibre. | පහත සෑම ප්‍රදේශයකම දැනට දැන්වීම් තියෙනවා. කුලිය, තැන්පතු මාස සහ දැනුම්දීමේ කාලය දිස්ත්‍රික්කයෙන් දිස්ත්‍රික්කයට බොහෝ වෙනස්. ඒ නිසා ඔබ ජීවත් වෙන්න කැමති තැනින් පටන් ගන්න — ඊට පස්සේ ලංකාවේ නිවසක් තෝරද්දී තීරණාත්මක දේ අනුව පෙරන්න: විදුලි බැකප්, ජල ප්‍රභවය සහ ෆයිබර්. |
| 298 | No areas have live listings yet. | තවම කිසිම ප්‍රදේශයක දැන්වීම් නැහැ. |
| 299 | Area pages appear automatically as owners list their properties. | හිමිකරුවන් නිවාස පළ කරන විට ප්‍රදේශ පිටු ස්වයංක්‍රීයව එකතු වෙනවා. |
| 300 | By district | දිස්ත්‍රික්කය අනුව |
| 301 | By city or town | නගරය අනුව |
| 302 | {name} District | {name} දිස්ත්‍රික්කය |
| 303 | Houses & Apartments for Rent in {where} | {where} හි කුලියට ඇති නිවාස සහ මහල් නිවාස |
| 304 | Renting in {where} at a glance | {where} හි කුලී නිවාස — කෙටියෙන් |
| 305 | {count} of the {n} rentals in {where} are houses. | {where} හි ඇති කුලී නිවාස {n}න් {count}ක් නිවාස වේ. |
| 306 | {count} of the {n} rentals in {where} are apartments. | {where} හි ඇති කුලී නිවාස {n}න් {count}ක් මහල් නිවාස වේ. |
| 307 | {count} of the {n} rentals in {where} are rooms. | {where} හි ඇති කුලී නිවාස {n}න් {count}ක් කාමර වේ. |
| 308 | {n} rentals are listed in {where} right now. | {where} හි දැනට කුලී නිවාස {n}ක් පළ කර ඇත. |
| 309 | A {beds}-bedroom place typically rents for about {rent} a month. | නිදන කාමර {beds}ක නිවසක සාමාන්‍ය මාසික කුලිය {rent} පමණ වේ. |
| 310 | Short or long-term rentals from owners and agents, each one reviewed before it goes live, with every contact number verified on WhatsApp. Free to search and free to contact. | හිමිකරුවන්ගෙන් සහ නියෝජිතයන්ගෙන් කෙටි හෝ දිගු කාලීන කුලී නිවාස — සෑම එකක්ම පළ කිරීමට පෙර පරීක්ෂා කළ, සෑම දුරකථන අංකයක්ම WhatsApp හරහා තහවුරු කළ. සෙවීමත් ඇමතීමත් නොමිලේ. |
| 311 | typical, from {n} listings | සාමාන්‍ය අගය, දැන්වීම් {n}කින් |
| 312 | {n} is offered as a short-term rental. | {n}ක් කෙටි කාලීන කුලියට දී ඇත. |
| 313 | {n} are offered as short-term rentals. | {n}ක් කෙටි කාලීන කුලියට දී ඇත. |
| 314 | Typical rent is the median asking rent of the live listings here, shown only where at least three listings share the bedroom count. | සාමාන්‍ය කුලිය යනු මෙහි දැනට ඇති දැන්වීම්වල ඉල්ලන කුලියේ මධ්‍යස්ථ අගයයි. එකම නිදන කාමර ගණනක් ඇති දැන්වීම් අවම වශයෙන් තුනක් ඇත්නම් පමණක් පෙන්වයි. |
| 315 | Rentals in other areas | වෙනත් ප්‍රදේශවල කුලී නිවාස |
| 316 | {n}+ rentals available in {where} | {where} හි කුලී නිවාස {n}+ ඇත |
| 317 | {n} rental available in {where} | {where} හි කුලී නිවාස {n}ක් ඇත |
| 318 | {n} rentals available in {where} | {where} හි කුලී නිවාස {n}ක් ඇත |

### Content pages: how to use, list your property, safety, request, preview (`lib/i18n/si/pages.ts`, 196)

| # | English | සිංහල |
|---|---|---|
| 1 | Landlord portfolio on Easy Rent | Easy Rent හි හිමිකරුගේ දැන්වීම් |
| 2 | 1 active listing | සක්‍රිය දැන්වීම් 1ක් |
| 3 | {n} active listings | සක්‍රිය දැන්වීම් {n}ක් |
| 4 | No active listings yet | තවම සක්‍රිය දැන්වීම් නැත |
| 5 | Check back later for new properties from {name}. | {name} පළ කරන අලුත් නිවාස බැලීමට පසුව නැවත පැමිණෙන්න. |
| 6 | Browse all listings | සියලු දැන්වීම් බලන්න |
| 7 | Status | තත්ත්වය |
| 8 | View | බලන්න |
| 9 | Step-by-Step Guides | පියවරෙන් පියවර මාර්ගෝපදේශ |
| 10 | How to Use <g>Easy Rent</g> | <g>Easy Rent</g> භාවිත කරන්නේ කෙසේද |
| 11 | Simple guides for renters and landlords. Connect directly with owners and agents. | කුලීකරුවන්ට සහ හිමිකරුවන්ට සරල මාර්ගෝපදේශ. හිමිකරුවන් සහ නියෝජිතයන් සමඟ සෘජුවම සම්බන්ධ වන්න. |
| 12 | Renter | කුලීකරු |
| 13 | Landlord | හිමිකරු |
| 14 | Find your home → | ඔබේ නිවස සොයාගන්න → |
| 15 | List your property → | ඔබේ දේපළ පළ කරන්න → |
| 16 | Quick Guides | කෙටි මාර්ගෝපදේශ |
| 17 | Two Simple <g>Journeys</g> | සරල <g>මාර්ග දෙකක්</g> |
| 18 | Pick your path and follow the steps below. | ඔබට ගැළපෙන මාර්ගය තෝරා පහත පියවර අනුගමනය කරන්න. |
| 19 | Find a rental, contact the owner directly | කුලී නිවසක් සොයා, හිමිකරු සෘජුවම අමතන්න |
| 20 | Optional | අත්‍යවශ්‍ය නැත |
| 21 | List free in 60 seconds, we verify, tenants call you | තත්පර 60කින් නොමිලේ පළ කරන්න — අපි තහවුරු කරනවා, කුලීකරුවන් ඔබට කතා කරනවා |
| 22 | Get Started | පටන් ගන්න |
| 23 | Jump right in | දැන්ම පටන් ගන්න |
| 24 | Go directly to where you need to be | ඔබට යා යුතු තැනට කෙලින්ම යන්න |
| 25 | Find rentals now | දැන්ම කුලී නිවාස සොයන්න |
| 26 | 100% free to list | පළ කිරීම 100% නොමිලේ |
| 27 | Manage your listings | ඔබේ දැන්වීම් කළමනාකරණය කරන්න |
| 28 | Free of charge | නොමිලේ |
| 29 | Existing users | දැනටමත් ගිණුම් ඇති අයට |
| 30 | Contact Support | සහාය කණ්ඩායම අමතන්න |
| 31 | We're here to help | උදව් කිරීමට අපි සූදානම් |
| 32 | Search with the filters that matter here | මෙරටට වැදගත් පෙරහන් සමඟ සොයන්න |
| 33 | Start from the homepage or Browse Listings. Narrow by city or district, property type, bedrooms and monthly rent — then by the things that actually decide a Sri Lankan rental: power backup, water source and fiber internet. | මුල් පිටුවෙන් හෝ “දැන්වීම් බලන්න” පිටුවෙන් පටන් ගන්න. නගරය හෝ දිස්ත්‍රික්කය, නිවසේ වර්ගය, කාමර ගණන සහ මාසික කුලිය අනුව පෙරන්න — ඉන්පසු ලංකාවේ කුලී නිවසක් තෝරාගැනීමේදී ඇත්තටම වැදගත් වන විදුලි බැකප්, ජල සැපයුම සහ fibre අන්තර්ජාලය අනුව. |
| 34 | Read the whole listing before you call | කතා කිරීමට පෙර සම්පූර්ණ දැන්වීම කියවන්න |
| 35 | Open any card for the full set: photos, monthly rent in LKR, the deposit in months, the notice period, and the power, water and fiber details. Every listing is checked before it appears here. | සම්පූර්ණ විස්තර සඳහා ඕනෑම දැන්වීමක් විවෘත කරන්න: ඡායාරූප, රුපියල්වලින් මාසික කුලිය, මාස ගණනින් තැන්පතුව, දැනුම්දීමේ කාලය, සහ විදුලි, ජල, fibre විස්තර. සෑම දැන්වීමක්ම මෙහි පළ වීමට පෙර පරීක්ෂා කෙරේ. |
| 36 | Call or WhatsApp the owner yourself | හිමිකරුට ඔබම කතා කරන්න, නැත්නම් WhatsApp කරන්න |
| 37 | The numbers on a listing belong to the owner or their agent and are verified over WhatsApp before they are shown. Tap Call or WhatsApp and arrange the viewing directly — no account and nothing to pay. | දැන්වීමක ඇති අංක හිමිකරුගේ හෝ ඔවුන්ගේ නියෝජිතයාගේ ඒවා වන අතර, පෙන්වීමට පෙර WhatsApp හරහා තහවුරු කෙරේ. “අමතන්න” හෝ WhatsApp ඔබා නිවස බැලීම සෘජුවම සකසාගන්න — ගිණුමක් අවශ්‍ය නැත, කිසිවක් ගෙවන්නත් නැත. |
| 38 | Save the search and let us watch it | සෙවුම සුරකින්න — අපි ඔබ වෙනුවෙන් බලාගන්නම් |
| 39 | A free account saves up to 3 searches. We email you when a new listing matches one of them, so you are not refreshing the page every evening. | නොමිලේ ගිණුමකින් සෙවුම් 3ක් දක්වා සුරැකිය හැක. ඒවාට ගැළපෙන අලුත් දැන්වීමක් ආ විට අපි ඔබට ඊමේල් කරනවා — එබැවින් හැමදාම රෑට පිටුව refresh කරන්න අවශ්‍ය නැත. |
| 40 | Go Premium for early access | කලින්ම දැකීමට Premium වෙත මාරු වන්න |
| 41 | Upgrade for a 24-hour head start on new listings, exclusive listings, and unlimited saved alerts. | අලුත් දැන්වීම් පැය 24ක් කලින් බැලීමට, විශේෂ දැන්වීම් සහ අසීමිත සුරැකි දැනුම්දීම් සඳහා upgrade කරන්න. |
| 42 | Create your free account | නොමිලේ ඔබේ ගිණුම සාදන්න |
| 43 | Sign up from List Your Property with an email and password. Listing is free and unlimited — no listing fee, no subscription, and no commission when you find a tenant. | “ඔබේ දේපළ පළ කරන්න” පිටුවෙන් ඊමේල් ලිපිනයක් සහ මුරපදයක් සමඟ ලියාපදිංචි වන්න. දැන්වීම් පළ කිරීම නොමිලේ සහ අසීමිතයි — දැන්වීම් ගාස්තු නැත, දායක මුදල් නැත, කුලීකරුවෙකු හමු වූ විට කොමිස් මුදල් නැත. |
| 44 | Add your property in 60 seconds | තත්පර 60කින් ඔබේ දේපළ එක් කරන්න |
| 45 | The short form asks six things: title, city, address, bedrooms, monthly rent and your phone number. The full form adds photos, deposit, notice period, power backup, water source and fiber — and you can come back and fill it in later. | කෙටි පෝරමයේ අසන්නේ කරුණු හයක් පමණි: මාතෘකාව, නගරය, ලිපිනය, කාමර ගණන, මාසික කුලිය සහ ඔබේ දුරකථන අංකය. සම්පූර්ණ පෝරමයේ ඡායාරූප, තැන්පතුව, දැනුම්දීමේ කාලය, විදුලි බැකප්, ජල සැපයුම සහ fibre ද ඇත — ඒවා පසුව පැමිණ පුරවන්නත් පුළුවන්. |
| 46 | Add your property | ඔබේ දේපළ එක් කරන්න |
| 47 | Go to Dashboard → Listings → New Listing and fill in the property details: location, rent, deposit, notice period, power backup, water source, fiber, photos and your contact numbers. | පාලක පුවරුව → දැන්වීම් → නව දැන්වීම වෙත ගොස් නිවසේ විස්තර පුරවන්න: ස්ථානය, කුලිය, තැන්පතුව, දැනුම්දීමේ කාලය, විදුලි බැකප්, ජල සැපයුම, fibre, ඡායාරූප සහ ඔබේ දුරකථන අංක. |
| 48 | Or send it to us on WhatsApp | නැත්නම් අපට WhatsApp කරන්න |
| 49 | No forms at all. WhatsApp us six photos and the address — our team prepares, verifies and publishes the listing for you, and you get your own account and edit links back over the same chat. | කිසිම පෝරමයක් නැත. ඡායාරූප හයක් සහ ලිපිනය අපට WhatsApp කරන්න — අපේ කණ්ඩායම ඔබ වෙනුවෙන් දැන්වීම සකසා, තහවුරු කර පළ කරනවා. ඔබේම ගිණුම සහ සංස්කරණ සබැඳි ඒ chat එකෙන්ම ඔබට ලැබෙනවා. |
| 50 | We verify it, then publish it | අපි තහවුරු කර, පසුව පළ කරනවා |
| 51 | We confirm your contact number over WhatsApp, run automated text and image checks on what you sent, and review it before it goes live. Only verified numbers are ever shown to tenants. | අපි ඔබේ දුරකථන අංකය WhatsApp හරහා තහවුරු කර, ඔබ එවූ පෙළ සහ ඡායාරූප ස්වයංක්‍රීයව පරීක්ෂා කර, පළ කිරීමට පෙර එය සමාලෝචනය කරනවා. කුලීකරුවන්ට පෙන්වන්නේ තහවුරු කළ අංක පමණි. |
| 52 | Tenants contact you directly | කුලීකරුවන් ඔබව සෘජුවම අමතනවා |
| 53 | Your phone and WhatsApp sit on the listing itself. Renters call or message you to arrange viewings — we never sit between you, and we take no cut of the rent. | ඔබේ දුරකථන අංකය සහ WhatsApp දැන්වීමේම ඇත. නිවස බැලීමට කුලීකරුවන් ඔබට කතා කරනවා, නැත්නම් පණිවිඩ එවනවා — අපි මැදිහත් නොවෙමු, කුලියෙන් කොටසක්ද නොගනිමු. |
| 54 | Watch how it is doing | දැන්වීම කොහොමද යන්නේ කියා බලන්න |
| 55 | Your dashboard carries a 30-day view graph, a 7-day total and how many people tapped Call or WhatsApp — on every plan, including free. Listings run for 3 months; contact us if you need yours extended or taken down. | ඔබේ පාලක පුවරුවේ දින 30ක නැරඹුම් ප්‍රස්තාරයක්, දින 7ක එකතුව සහ ඇමතීමට හෝ WhatsApp කිරීමට කී දෙනෙක් ඔබා ඇත්දැයි පෙන්වයි — නොමිලේ සැලසුම ඇතුළුව සෑම සැලසුමකම. දැන්වීමක් මාස 3ක් සක්‍රියයි; කාලය දීර්ඝ කිරීමට හෝ ඉවත් කිරීමට අවශ්‍ය නම් අපව අමතන්න. |
| 56 | We share it on our own channels | අපි එය අපේම නාලිකාවල බෙදාගන්නවා |
| 57 | If you say yes — we ask over WhatsApp, once per listing — your property also goes out on Easy Rent’s own social accounts, in front of renters who never opened the site. | ඔබ කැමති නම් — එක් දැන්වීමකට එක් වරක් අපි WhatsApp හරහා අසනවා — ඔබේ නිවස Easy Rent හි සමාජ මාධ්‍ය ගිණුම්වලද පළ වී, වෙබ් අඩවිය කවදාවත් විවෘත නොකළ කුලීකරුවන්ටද පෙනෙනවා. |
| 58 | Boost visibility | දැන්වීම වැඩි දෙනෙකුට පෙන්වන්න |
| 59 | Boost (LKR 250/7 days), Featured (LKR 500/7 days), or Urgent (LKR 150/7 days) add-ons help your listing stand out. Contact support after payment to activate. | Boost (දින 7කට LKR 250), Featured (දින 7කට LKR 500) හෝ Urgent (දින 7කට LKR 150) අමතර සේවා ඔබේ දැන්වීම කැපී පෙනීමට උදව් වේ. ගෙවීමෙන් පසු සක්‍රිය කිරීමට සහාය කණ්ඩායම අමතන්න. |
| 60 | Contact | අමතන්න |
| 61 | Move in | පදිංචි වන්න |
| 62 | Add | එක් කරන්න |
| 63 | Verify | තහවුරු කිරීම |
| 64 | Get calls | ඇමතුම් ලබාගන්න |
| 65 | Track | ප්‍රගතිය බලන්න |
| 66 | Sign Up | ලියාපදිංචි වන්න |
| 67 | LKR/mo | LKR/මසකට |
| 68 | Calls | ඇමතුම් |
| 69 | Hi! | ආයුබෝවන්! |
| 70 | Call? | කතා කරන්නද? |
| 71 | Listing ready | දැන්වීම සූදානම් |
| 72 | For Landlords & Property Owners | හිමිකරුවන් සහ දේපළ අයිතිකරුවන් සඳහා |
| 73 | List Your Property on <g>Easy Rent</g> | ඔබේ දේපළ <g>Easy Rent</g> හි පළ කරන්න |
| 74 | Totally, 100% free of charge. | සම්පූර්ණයෙන්ම, 100% නොමිලේ. |
| 75 | Reviewed listings, and tenants contact you directly. No listing fee and no commission. | පරීක්ෂා කළ දැන්වීම්, කුලීකරුවන් ඔබව සෘජුවම අමතනවා. දැන්වීම් ගාස්තු නැත, කොමිස් මුදල් නැත. |
| 76 | Reach tenants looking for mid-to-long-term rentals in Sri Lanka. Hassle-free management. | ලංකාවේ මැදි හා දිගු කාලීන කුලී නිවාස සොයන කුලීකරුවන් වෙත ළඟා වන්න. කරදරයක් නැතිව කළමනාකරණය කරන්න. |
| 77 | Already have an account? Sign in | දැනටමත් ගිණුමක් තිබේද? පිවිසෙන්න |
| 78 | Two Ways to List — <g>Both 100% Free</g> | පළ කිරීමට ක්‍රම දෙකක් — <g>දෙකම 100% නොමිලේ</g> |
| 79 | Pick whichever is easier. Either way, we verify before it goes live — and neither one costs you a rupee. | ඔබට පහසු ක්‍රමය තෝරන්න. කුමන ක්‍රමයෙන් වුවත්, පළ කිරීමට පෙර අපි තහවුරු කරනවා — එකකටවත් ඔබට රුපියලක්වත් වැය වෙන්නේ නැත. |
| 80 | The 60-second form | තත්පර 60ක පෝරමය |
| 81 | Six quick fields — title, city, address, bedrooms, rent, and your phone number. We call or WhatsApp you to confirm the details and photos before it goes live. | ඉක්මන් කොටස් හයක් — මාතෘකාව, නගරය, ලිපිනය, කාමර ගණන, කුලිය සහ ඔබේ දුරකථන අංකය. පළ කිරීමට පෙර විස්තර සහ ඡායාරූප තහවුරු කරගැනීමට අපි ඔබට කතා කරනවා, නැත්නම් WhatsApp කරනවා. |
| 82 | Start the 60-second form | තත්පර 60ක පෝරමය අරඹන්න |
| 83 | The WhatsApp concierge | WhatsApp සහාය සේවාව |
| 84 | No forms at all. WhatsApp us 6 photos and the address — our team prepares, verifies, and publishes the listing for you. You just approve it. | කිසිම පෝරමයක් නැත. ඡායාරූප 6ක් සහ ලිපිනය අපට WhatsApp කරන්න — අපේ කණ්ඩායම ඔබ වෙනුවෙන් දැන්වීම සකසා, තහවුරු කර පළ කරනවා. ඔබට තිබෙන්නේ එය අනුමත කිරීම පමණයි. |
| 85 | <b>Founding landlords:</b> listing is totally, 100% free of charge and unlimited, and you deal with tenants directly by phone or WhatsApp. Early landlords set the standard — and help us decide what gets built next. | <b>මුල්ම හිමිකරුවන්ට:</b> දැන්වීම් පළ කිරීම සම්පූර්ණයෙන්ම, 100% නොමිලේ සහ අසීමිතයි. කුලීකරුවන් සමඟ ඔබ දුරකථනයෙන් හෝ WhatsApp හරහා සෘජුවම කටයුතු කරනවා. මුල්ම හිමිකරුවන් ප්‍රමිතිය තීරණය කරනවා — ඊළඟට අප හදන්නේ මොනවාද යන්නත් තීරණය කිරීමට උදව් කරනවා. |
| 86 | Why List With Us | අප සමඟ පළ කළ යුත්තේ ඇයි |
| 87 | We Make Listing <g>Effortless</g> | අපි දැන්වීම් පළ කිරීම <g>පහසු කරනවා</g> |
| 88 | We verify and publish your listing free of charge, then get out of the way — tenants reach you directly, and you can see how the listing is doing. | අපි ඔබේ දැන්වීම නොමිලේ තහවුරු කර පළ කරනවා, ඉන්පසු මැදිහත් නොවෙමු — කුලීකරුවන් ඔබව සෘජුවම අමතනවා, දැන්වීම කොහොමද යන්නේ කියා ඔබට බලාගත හැක. |
| 89 | We verify and publish your listing, then get out of the way — tenants reach you directly, and you can see how the listing is doing. | අපි ඔබේ දැන්වීම තහවුරු කර පළ කරනවා, ඉන්පසු මැදිහත් නොවෙමු — කුලීකරුවන් ඔබව සෘජුවම අමතනවා, දැන්වීම කොහොමද යන්නේ කියා ඔබට බලාගත හැක. |
| 90 | How It Works for <g>Landlords</g> | <g>හිමිකරුවන්ට</g> මෙය ක්‍රියා කරන්නේ මෙහෙමයි |
| 91 | Four straightforward steps, no hidden fees, no fees at all. | සරල පියවර හතරක් — සැඟවුණු ගාස්තු නැත, කිසිම ගාස්තුවක් නැත. |
| 92 | Common Questions | නිතර අසන ප්‍රශ්න |
| 93 | Before You <g>Ask</g> | ඔබ <g>අසන්න කලින්</g> |
| 94 | Ready to Find Your Next Tenant? | ඔබේ ඊළඟ කුලීකරු සොයාගන්න සූදානම්ද? |
| 95 | Be one of the first landlords on Sri Lanka's most transparent rental platform — checked, direct, and totally 100% free of charge. | ලංකාවේ වඩාත්ම විනිවිද කුලී වේදිකාවේ මුල්ම හිමිකරුවන්ගෙන් කෙනෙක් වන්න — පරීක්ෂා කළ, සෘජු, සම්පූර්ණයෙන්ම 100% නොමිලේ. |
| 96 | Manage your listings in one place and let qualified tenants contact you directly. Totally, 100% free of charge. | ඔබේ දැන්වීම් එකම තැනකින් කළමනාකරණය කරන්න, සුදුසු කුලීකරුවන්ට ඔබව සෘජුවම අමතන්න ඉඩ දෙන්න. සම්පූර්ණයෙන්ම, 100% නොමිලේ. |
| 97 | List Your Property Now | දැන්ම ඔබේ දේපළ පළ කරන්න |
| 98 | No listing fee, no subscription, no commission when you find a tenant. List one property or fifty — the price is the same, and the price is nothing. | දැන්වීම් ගාස්තු නැත, දායක මුදල් නැත, කුලීකරුවෙකු හමු වූ විට කොමිස් මුදල් නැත. එක නිවසක් පළ කළත් පනහක් පළ කළත් — මිල එකමයි, ඒ මිල බිංදුවයි. |
| 99 | Your contact numbers are shown on your listing. Tenants call or WhatsApp you directly, no delays. | ඔබේ දුරකථන අංක ඔබේ දැන්වීමේ පෙන්වයි. කුලීකරුවන් ප්‍රමාදයකින් තොරව ඔබට සෘජුවම කතා කරනවා, නැත්නම් WhatsApp කරනවා. |
| 100 | See How Your Listing Is Doing | ඔබේ දැන්වීම කොහොමද යන්නේ කියා බලන්න |
| 101 | Free Insight | නොමිලේ තොරතුරු |
| 102 | Dedicated Ops Support | කැපවූ සහාය කණ්ඩායමක් |
| 103 | Our ops team verifies your contact number, checks your listing, and publishes it. You handle tenant contact directly. | අපේ කණ්ඩායම ඔබේ දුරකථන අංකය තහවුරු කර, දැන්වීම පරීක්ෂා කර, පළ කරනවා. කුලීකරුවන් සමඟ කටයුතු කරන්නේ ඔබම සෘජුවම. |
| 104 | Verification | තහවුරු කිරීම |
| 105 | 3-Month Active Listings | මාස 3ක් සක්‍රිය දැන්වීම් |
| 106 | Your listing remains active for 3 months with easy renewal. No daily re-posting needed. | ඔබේ දැන්වීම මාස 3ක් සක්‍රියව පවතින අතර පහසුවෙන් අලුත් කළ හැක. දිනපතා නැවත පළ කිරීමට අවශ්‍ය නැත. |
| 107 | Set & Forget | එක් වරක් සකසා අමතක කරන්න |
| 108 | Verified Contact Numbers | තහවුරු කළ දුරකථන අංක |
| 109 | Only platform-verified phone numbers are shown to tenants, reducing spam and ensuring real communication. | කුලීකරුවන්ට පෙන්වන්නේ අප තහවුරු කළ දුරකථන අංක පමණි — එමගින් ව්‍යාජ ඇමතුම් අඩු වී, සැබෑ සම්බන්ධතා ඇති වේ. |
| 110 | No Spam | ව්‍යාජ ඇමතුම් නැත |
| 111 | Business Accounts | ව්‍යාපාරික ගිණුම් |
| 112 | Manage multiple properties under a single business account. Ideal for agencies and portfolio landlords. | නිවාස කිහිපයක් එකම ව්‍යාපාරික ගිණුමක් යටතේ කළමනාකරණය කරන්න. ආයතනවලට සහ නිවාස රැසක් ඇති හිමිකරුවන්ට ඉතා සුදුසුයි. |
| 113 | For Agencies | ආයතන සඳහා |
| 114 | Free, Unlimited Listings | නොමිලේ, අසීමිත දැන්වීම් |
| 115 | No listing fee and no commission when you find a tenant. List one property or fifty. Paid visibility is optional and never required to publish. | දැන්වීම් ගාස්තු නැත, කුලීකරුවෙකු හමු වූ විට කොමිස් මුදල් නැත. එක නිවසක් හෝ පනහක් පළ කරන්න. ගෙවා ලබාගන්නා අමතර ප්‍රචාරණය අත්‍යවශ්‍ය නොවේ — පළ කිරීමට එය කිසිදා අවශ්‍ය නැත. |
| 116 | Open the Form | පෝරමය විවෘත කරන්න |
| 117 | You're already signed in — start from the button above and go straight to the listing form. | ඔබ දැනටමත් පිවිස ඇත — ඉහත බොත්තම ඔබා කෙලින්ම දැන්වීම් පෝරමයට යන්න. |
| 118 | Create your free landlord account in under a minute. | විනාඩියකටත් අඩු කාලයකින් නොමිලේ හිමිකරු ගිණුමක් සාදන්න. |
| 119 | Submit Your Property | ඔබේ දේපළ ඉදිරිපත් කරන්න |
| 120 | Fill in property details, upload photos, and add your contact numbers. | නිවසේ විස්තර පුරවා, ඡායාරූප උඩුගත කර, ඔබේ දුරකථන අංක එක් කරන්න. |
| 121 | We Verify & Publish | අපි තහවුරු කර පළ කරනවා |
| 122 | Our ops team reviews your listing, verifies your contact number, and publishes it. | අපේ කණ්ඩායම ඔබේ දැන්වීම සමාලෝචනය කර, දුරකථන අංකය තහවුරු කර, පළ කරනවා. |
| 123 | Tenants Contact You Directly | කුලීකරුවන් ඔබව සෘජුවම අමතනවා |
| 124 | Visitors see your phone and WhatsApp on the listing. They contact you directly to arrange viewings. | පැමිණෙන අයට දැන්වීමේ ඔබේ දුරකථන අංකය සහ WhatsApp පෙනේ. නිවස බැලීමට ඔවුන් ඔබව සෘජුවම අමතනවා. |
| 125 | Is it really free? | මෙය ඇත්තටම නොමිලේද? |
| 126 | Yes — totally, 100% free of charge. No listing fee, no subscription, no commission when you find a tenant, and no charge when a tenant calls you. There is no card to enter and no trial to cancel. | ඔව් — සම්පූර්ණයෙන්ම, 100% නොමිලේ. දැන්වීම් ගාස්තු නැත, දායක මුදල් නැත, කුලීකරුවෙකු හමු වූ විට කොමිස් නැත, කුලීකරුවෙකු ඔබට කතා කළ විට ගාස්තුවක් නැත. කාඩ්පත් විස්තර ඇතුළත් කිරීමක් හෝ අවලංගු කළ යුතු අත්හදා බැලීමක් නැත. |
| 127 | Do I need professional photos? | වෘත්තීය ඡායාරූප අවශ්‍යද? |
| 128 | No — clear phone photos work fine. Or WhatsApp us 6 photos and we will prepare the listing for you. | නැත — ෆෝන් එකෙන් ගත් පැහැදිලි ඡායාරූප ප්‍රමාණවත්. නැත්නම් ඡායාරූප 6ක් අපට WhatsApp කරන්න, අපි ඔබ වෙනුවෙන් දැන්වීම සකසන්නම්. |
| 129 | Who talks to the tenants? | කුලීකරුවන් සමඟ කතා කරන්නේ කවුද? |
| 130 | You do, directly. Your verified phone number and WhatsApp appear on the listing — we do not sit between you and a tenant, and we take no commission when you let your property. | ඔබම, සෘජුවම. ඔබේ තහවුරු කළ දුරකථන අංකය සහ WhatsApp දැන්වීමේ පෙන්වයි — ඔබ සහ කුලීකරු අතර අපි මැදිහත් නොවෙමු, නිවස කුලියට දුන් විට කොමිස් මුදලක්ද නොගනිමු. |
| 131 | I already posted on ikman or Facebook. Why list here too? | මම දැනටමත් ikman හෝ Facebook හි පළ කළා. මෙහිත් පළ කළ යුත්තේ ඇයි? |
| 132 | Because it costs you absolutely nothing to also be here, and it reaches renters who want reviewed listings with verified contact numbers. Your listing stays active for 3 months with no daily re-posting, and verification badges make your property stand out. | මෙහිත් සිටීමට ඔබට කිසිම වියදමක් නැති නිසා. තහවුරු කළ දුරකථන අංක සහිත, පරීක්ෂා කළ දැන්වීම් සොයන කුලීකරුවන් වෙත එය ළඟා වෙනවා. දිනපතා නැවත පළ නොකර ඔබේ දැන්වීම මාස 3ක් සක්‍රියව පවතින අතර, තහවුරු කිරීමේ ලාංඡන නිසා ඔබේ නිවස කැපී පෙනෙනවා. |
| 133 | How long until my listing goes live? | මගේ දැන්වීම පළ වීමට කොපමණ කාලයක් ගතවේද? |
| 134 | After our team verifies it — we call or WhatsApp you to confirm the details first. Verified listings earn a badge tenants can trust. | අපේ කණ්ඩායම එය තහවුරු කළ පසු — මුලින්ම විස්තර තහවුරු කරගැනීමට අපි ඔබට කතා කරනවා, නැත්නම් WhatsApp කරනවා. තහවුරු කළ දැන්වීම්වලට කුලීකරුවන් විශ්වාස කරන ලාංඡනයක් ලැබෙනවා. |
| 135 | Can I list more than one property? | මට නිවාස එකකට වඩා පළ කළ හැකිද? |
| 136 | Yes — unlimited properties, every one of them 100% free of charge. Agencies and portfolio landlords can also get a business account to manage listings as a team. | ඔව් — අසීමිත නිවාස, ඒ සෑම එකක්ම 100% නොමිලේ. ආයතනවලට සහ නිවාස රැසක් ඇති හිමිකරුවන්ට කණ්ඩායමක් ලෙස දැන්වීම් කළමනාකරණය කිරීමට ව්‍යාපාරික ගිණුමක්ද ලබාගත හැක. |
| 137 | Will I know if anyone is looking at my listing? | මගේ දැන්වීම කවුරුහරි බලනවාද කියා මට දැනගත හැකිද? |
| 138 | Yes. Every listing shows a 30-day view graph and a 7-day total in your dashboard, free on every plan. Counts start the day you publish. We can tell you how many times a listing was opened, not who opened it — we do not track visitors between days. | ඔව්. සෑම දැන්වීමකටම දින 30ක නැරඹුම් ප්‍රස්තාරයක් සහ දින 7ක එකතුවක් ඔබේ පාලක පුවරුවේ පෙන්වයි — සෑම සැලසුමකම නොමිලේ. ගණන් කිරීම ආරම්භ වන්නේ ඔබ පළ කරන දිනයේ සිටයි. දැන්වීම කී වතාවක් විවෘත කළාද යන්න අපට කිව හැකි නමුත්, එය විවෘත කළේ කවුදැයි කිව නොහැක — අපි දින අතර පැමිණෙන්නන් ලුහුබඳින්නේ නැත. |
| 139 | Can you create the listing for me? | මා වෙනුවෙන් දැන්වීම සකසා දිය හැකිද? |
| 140 | Yes. WhatsApp us 6 photos and the address, and our team prepares and publishes the listing for you — free. | ඔව්. ඡායාරූප 6ක් සහ ලිපිනය අපට WhatsApp කරන්න — අපේ කණ්ඩායම ඔබ වෙනුවෙන් දැන්වීම සකසා පළ කරනවා, නොමිලේ. |
| 141 | Or WhatsApp us your photos | නැත්නම් ඔබේ ඡායාරූප අපට WhatsApp කරන්න |
| 142 | Tell brokers what you're looking for | ඔබ සොයන දේ තැරැව්කරුවන්ට කියන්න |
| 143 | Post your requirement once and any broker on Easy Rent can see it and reach out — free, and Easy Rent never takes a commission. | ඔබේ අවශ්‍යතාව එක් වරක් පළ කරන්න. Easy Rent හි ඕනෑම තැරැව්කරුවෙකුට එය දැක ඔබව සම්බන්ධ කරගත හැක — එය නොමිලේ, Easy Rent කිසිදා කොමිස් මුදලක් නොගනී. |
| 144 | Sent. Brokers on Easy Rent can now see your requirement and get in touch directly — Easy Rent never takes a commission, and neither does posting this request cost anything. | යැව්වා. Easy Rent හි තැරැව්කරුවන්ට දැන් ඔබේ අවශ්‍යතාව දැක ඔබව සෘජුවම සම්බන්ධ කරගත හැක. Easy Rent කිසිදා කොමිස් මුදලක් නොගනී, මෙම ඉල්ලීම පළ කිරීමටත් කිසිම ගාස්තුවක් නැත. |
| 145 | Sending… | යවමින්… |
| 146 | Post my request | මගේ ඉල්ලීම පළ කරන්න |
| 147 | Failed to submit | යැවීමට නොහැකි විය |
| 148 | City (e.g. Colombo) | නගරය (උදා: Colombo) |
| 149 | District (optional) | දිස්ත්‍රික්කය (අත්‍යවශ්‍ය නැත) |
| 150 | Min LKR | අවම LKR |
| 151 | Max LKR | උපරිම LKR |
| 152 | Anything else brokers should know | තැරැව්කරුවන් දැනගත යුතු වෙනත් දෑ |
| 153 | Your phone number | ඔබේ දුරකථන අංකය |
| 154 | Your name (optional) | ඔබේ නම (අත්‍යවශ්‍ය නැත) |
| 155 | Easy Rent puts you in touch with owners and agents directly. We review listings, but we do not inspect properties or check who owns them, and we never handle rent or deposits. These steps protect you whichever site you rent through. | Easy Rent ඔබව හිමිකරුවන් සහ නියෝජිතයන් සමඟ සෘජුවම සම්බන්ධ කරයි. අපි දැන්වීම් පරීක්ෂා කළත්, නිවාස ගොස් පරීක්ෂා කිරීම හෝ ඒවායේ අයිතිය සොයා බැලීම නොකරමු. කුලිය හෝ තැන්පතු මුදල් අප අතින් කිසිදා ගනුදෙනු නොවේ. ඔබ කුමන වෙබ් අඩවියක් හරහා නිවසක් කුලියට ගත්තත්, මෙම පියවර ඔබව ආරක්ෂා කරයි. |
| 156 | Before you pay anything | කිසිවක් ගෙවීමට පෙර |
| 157 | <b>See the property in person first.</b> Never pay an advance, deposit or “booking fee” for a place you have not visited. | <b>මුලින්ම නිවස ඔබම ගොස් බලන්න.</b> ඔබ නොදුටු ස්ථානයකට කිසිවිටෙක අත්තිකාරම්, තැන්පතු හෝ “වෙන්කිරීමේ ගාස්තු” ගෙවන්න එපා. |
| 158 | <b>If an agent is involved, agree any fee in writing</b> before the viewing, and know who it is payable to. | නිවස බැලීමට පෙර, <b>නියෝජිතයෙකු සම්බන්ධ නම් ඕනෑම ගාස්තුවක් ලිඛිතව එකඟ කරගන්න</b>. එය ගෙවිය යුත්තේ කාටදැයි දැනගන්න. |
| 159 | <b>Put the tenancy in writing</b> — rent, advance, deposit, notice period, who pays utilities, and the condition of the property. | <b>කුලී ගිවිසුම ලිඛිතව සකසා ගන්න</b> — කුලිය, අත්තිකාරම, තැන්පතුව, දැනුම්දීමේ කාලය, විදුලි-ජල බිල් ගෙවන්නේ කවුද, සහ නිවසේ තත්ත්වය. |
| 160 | <b>Pay the owner or their authorised agent only</b>, by a traceable method, and get a signed receipt every time. | සොයා බැලිය හැකි ක්‍රමයකින් <b>හිමිකරුට හෝ හිමිකරුගේ බලයලත් නියෝජිතයාට පමණක් ගෙවන්න</b>. සෑම ගෙවීමකටම අත්සන් කළ රිසිට්පතක් ලබාගන්න. |
| 161 | Warning signs | අනතුරු ඇඟවීමේ සලකුණු |
| 162 | Rent far below others in the same area. | එම ප්‍රදේශයේ අනෙක් නිවාසවලට වඩා බොහෝ අඩු කුලියක්. |
| 163 | The “owner” is abroad and asks you to pay before handing over keys by courier. | “හිමිකරු” විදේශගතව සිටිමින්, යතුරු කුරියර් කිරීමට පෙර මුදල් ගෙවන්න කියා ඉල්ලීම. |
| 164 | Pressure to pay today because “many people are interested”. | “බොහෝ දෙනෙක් කැමතියි” කියා අදම ගෙවන්න බල කිරීම. |
| 165 | Requests to pay by gift card, cryptocurrency, money transfer service or to a third person’s account. | තෑගි කාඩ්පත්, ක්‍රිප්ටෝ මුදල්, මුදල් හුවමාරු සේවා හරහා හෝ තුන්වන පුද්ගලයෙකුගේ ගිණුමකට ගෙවන්න කියා ඉල්ලීම. |
| 166 | Requests for your bank login, card number, OTP codes or copies of your NIC before a viewing. | නිවස බැලීමට පෙර ඔබේ බැංකු පිවිසුම් විස්තර, කාඩ්පත් අංකය, OTP කේත හෝ ජාතික හැඳුනුම්පතේ පිටපත් ඉල්ලීම. |
| 167 | A number on the listing that is different from the one you end up speaking to. | දැන්වීමේ ඇති අංකය සහ ඔබ ඇත්තටම කතා කරන අංකය එකිනෙකට වෙනස් වීම. |
| 168 | Easy Rent will never ask you for a password, one-time code or payment over the phone or WhatsApp in order to see or rent a property. | නිවසක් බැලීමට හෝ කුලියට ගැනීමට, Easy Rent කිසිදා දුරකථනයෙන් හෝ WhatsApp හරහා ඔබෙන් මුරපදයක්, එක්වරක් පමණක් භාවිත කරන කේතයක් හෝ මුදල් ඉල්ලන්නේ නැත. |
| 169 | Report a listing | දැන්වීමක් ගැන පැමිණිලි කරන්න |
| 170 | If a listing looks wrong, email us the listing link and what happened. We will review it and may remove it. If you have lost money, report it to the Sri Lanka Police as well, and keep every message and receipt. | දැන්වීමක වැරැද්දක් පෙනේ නම්, එහි සබැඳිය සහ සිදු වූ දේ අපට ඊමේල් කරන්න. අපි එය පරීක්ෂා කර අවශ්‍ය නම් ඉවත් කරන්නම්. ඔබට මුදල් අහිමි වී ඇත්නම්, ශ්‍රී ලංකා පොලිසියටද පැමිණිලි කරන්න. සියලු පණිවිඩ සහ රිසිට්පත් සුරක්ෂිතව තබාගන්න. |
| 171 | Browse listings | දැන්වීම් බලන්න |
| 172 | Page Not Found | පිටුව හමු නොවීය |
| 173 | The page you are looking for might have been removed, had its name changed, or is temporarily unavailable. | ඔබ සොයන පිටුව ඉවත් කර හෝ නම වෙනස් කර තිබිය හැක, නැත්නම් තාවකාලිකව ලබාගත නොහැක. |
| 174 | Back to Home | මුල් පිටුවට ආපසු |
| 175 | Rent to be confirmed | කුලිය තවම තහවුරු කර නැත |
| 176 | LKR {amount} / month | මසකට LKR {amount} |
| 177 | Not stated | සඳහන් කර නැත |
| 178 | This is only a preview — nothing is published. | මෙය පෙරදසුනක් පමණි — කිසිවක් පළ කර නැත. |
| 179 | We found your advert on Facebook and would like to list it on Easy Rent, free of charge. Reply <b>YES</b> on WhatsApp and we will publish it. Reply <b>NO</b> and we will delete everything we hold. If you do not reply, we will not publish it. | ඔබේ දැන්වීම Facebook හි අපට හමු වුණා. එය Easy Rent හි නොමිලේ පළ කිරීමට අපි කැමතියි. WhatsApp එකෙන් <b>YES</b> ලෙස පිළිතුරු දුන්නොත් අපි එය පළ කරන්නම්. <b>NO</b> ලෙස පිළිතුරු දුන්නොත් අප සතු සියල්ල මකා දමන්නම්. ඔබ පිළිතුරු නොදුන්නොත් අපි එය පළ නොකරමු. |
| 180 | Your property | ඔබේ නිවස |
| 181 | What listing on Easy Rent means | Easy Rent හි දැන්වීමක් පළ කිරීමෙන් ලැබෙන දේ |
| 182 | Tenants contact you directly on your own number. We never take a commission. | කුලීකරුවන් ඔබව ඔබේම අංකයට සෘජුවම අමතනවා. අපි කිසිදා කොමිස් මුදලක් නොගනිමු. |
| 183 | We may also share it on Easy Rent’s Facebook, Instagram and TikTok pages. Your phone number is never shown in those posts. | අපි එය Easy Rent හි Facebook, Instagram සහ TikTok පිටුවලද බෙදාගන්නට ඉඩ ඇත. එම පළ කිරීම්වල ඔබේ දුරකථන අංකය කිසිදා නොපෙන්වයි. |
| 184 | It is completely free, and you can remove it at any time by replying REMOVE. | මෙය සම්පූර්ණයෙන්ම නොමිලේ. REMOVE ලෙස පිළිතුරු දී ඕනෑම වේලාවක එය ඉවත් කළ හැක. |
| 185 | Monthly rent | මාසික කුලිය |
| 186 | Dismiss | වසන්න |
| 187 | Also have a property to rent out? | කුලියට දීමට දේපළක්ද තිබේද? |
| 188 | List it free in 60 seconds — or WhatsApp us 6 photos and we'll do it for you. | තත්පර 60කින් නොමිලේ පළ කරන්න — නැත්නම් ඡායාරූප 6ක් අපට WhatsApp කරන්න, අපි ඔබ වෙනුවෙන් කරන්නම්. |
| 189 | List it free in 60 seconds. | තත්පර 60කින් නොමිලේ පළ කරන්න. |
| 190 | List it free — or WhatsApp us 6 photos and we'll do it for you. | නොමිලේ පළ කරන්න — නැත්නම් ඡායාරූප 6ක් අපට WhatsApp කරන්න, අපි ඔබ වෙනුවෙන් කරන්නම්. |
| 191 | List it free. | නොමිලේ පළ කරන්න. |
| 192 | List in 60 seconds | තත්පර 60කින් පළ කරන්න |
| 193 | List your property | ඔබේ දේපළ පළ කරන්න |
| 194 | Effective: | බලපැවැත්වෙන දිනය: |
| 195 | Contents | පටුන |
| 196 | <b>Check who you are dealing with.</b> Ask to see the deed (or the owner's written authority, if you are dealing with an agent) and match the name to their national identity card. | <b>ඔබ ගනුදෙනු කරන්නේ කා සමඟදැයි සොයා බලන්න.</b> ඔප්පුව (නැත්නම් ඔබ කතා කරන්නේ නියෝජිතයෙකු සමඟ නම්, හිමිකරුගේ ලිඛිත බලය) පෙන්වන්න කියා ඉල්ලා, එහි නම ඔවුන්ගේ ජාතික හැඳුනුම්පතේ නම සමඟ ගළපා බලන්න. |

### Sign in, sign up, password reset (`lib/i18n/si/auth.ts`, 65)

| # | English | සිංහල |
|---|---|---|
| 1 | Email | ඊමේල් |
| 2 | Enter your email | ඔබේ ඊමේල් ලිපිනය ඇතුළත් කරන්න |
| 3 | Password | මුරපදය |
| 4 | Sign up | ලියාපදිංචි වන්න |
| 5 | Authentication service is not configured. Please contact support. | පිවිසුම් සේවාව තවම සකසා නැත. කරුණාකර අපේ සහාය කණ්ඩායම අමතන්න. |
| 6 | Please verify your email before signing in. Check your inbox for the verification link we sent when you signed up. | පිවිසීමට පෙර ඔබේ ඊමේල් ලිපිනය තහවුරු කරන්න. ඔබ ලියාපදිංචි වූ විට අප එවූ තහවුරු කිරීමේ සබැඳිය ඔබේ ඊමේල් එකේ ඇත. |
| 7 | Invalid email or password. Please try again. | ඊමේල් ලිපිනය හෝ මුරපදය වැරදියි. නැවත උත්සාහ කරන්න. |
| 8 | Passwords do not match. | මුරපද දෙක නොගැළපේ. |
| 9 | We couldn't create an account with these details. If you already have an account, please sign in or reset your password. | මෙම විස්තරවලින් ගිණුමක් සෑදිය නොහැකි විය. ඔබට දැනටමත් ගිණුමක් තිබේ නම්, පිවිසෙන්න හෝ මුරපදය යළි සකසන්න. |
| 10 | Too many sign-up attempts. Please try again in about an hour. | ලියාපදිංචි වීමට බොහෝ වාර ගණනක් උත්සාහ කර ඇත. පැයකින් පමණ නැවත උත්සාහ කරන්න. |
| 11 | Failed to create user. Please try again. | ගිණුම සෑදීමට නොහැකි විය. නැවත උත්සාහ කරන්න. |
| 12 | An account with this email may already exist. Please sign in or use a different email. | මෙම ඊමේල් ලිපිනයෙන් දැනටමත් ගිණුමක් තිබිය හැක. පිවිසෙන්න, නැත්නම් වෙනත් ඊමේල් ලිපිනයක් භාවිත කරන්න. |
| 13 | We couldn't create your account. Please try again or contact support. | ඔබේ ගිණුම සෑදිය නොහැකි විය. නැවත උත්සාහ කරන්න, නැත්නම් අපේ සහාය කණ්ඩායම අමතන්න. |
| 14 | If an account exists for this email, we've sent a password reset link. | මෙම ඊමේල් ලිපිනයට ගිණුමක් තිබේ නම්, මුරපදය යළි සැකසීමේ සබැඳියක් අපි එවා ඇත. |
| 15 | New password and confirmation do not match. | නව මුරපදය සහ තහවුරු කළ මුරපදය නොගැළපේ. |
| 16 | This reset link is invalid or has expired. Please request a new one. | මෙම සබැඳිය වලංගු නැත, නැත්නම් කල් ඉකුත් වී ඇත. කරුණාකර අලුත් එකක් ඉල්ලන්න. |
| 17 | Your password has been reset. You can now sign in with your new password. | ඔබේ මුරපදය යළි සකසා ඇත. දැන් නව මුරපදයෙන් පිවිසිය හැක. |
| 18 | Current password is incorrect. | වත්මන් මුරපදය වැරදියි. |
| 19 | New password must be different from the current password. | නව මුරපදය වත්මන් මුරපදයට වඩා වෙනස් විය යුතුය. |
| 20 | New password and confirmation password do not match. | නව මුරපදය සහ තහවුරු කළ මුරපදය නොගැළපේ. |
| 21 | Password updated successfully. | මුරපදය සාර්ථකව යාවත්කාලීන කළා. |
| 22 | Please use the password reset flow to set a new password. | නව මුරපදයක් සැකසීමට "මුරපදය අමතකද?" විකල්පය භාවිත කරන්න. |
| 23 | Incorrect password. Please try again. | මුරපදය වැරදියි. නැවත උත්සාහ කරන්න. |
| 24 | Account updated successfully. | ගිණුම සාර්ථකව යාවත්කාලීන කළා. |
| 25 | Reset your password | ඔබේ මුරපදය යළි සකසන්න |
| 26 | Enter the email address associated with your account and we'll send you a link to reset your password. | ඔබේ ගිණුමට අදාළ ඊමේල් ලිපිනය ඇතුළත් කරන්න. මුරපදය යළි සැකසීමට සබැඳියක් අපි එවන්නම්. |
| 27 | Sending link… | සබැඳිය එවමින්… |
| 28 | Send reset link | සබැඳිය එවන්න |
| 29 | Back to sign in | පිවිසුම් පිටුවට ආපසු |
| 30 | Sign in to your account | ඔබේ ගිණුමට පිවිසෙන්න |
| 31 | Create your account | ඔබේ ගිණුම සාදන්න |
| 32 | Forgot your password? | මුරපදය අමතකද? |
| 33 | Confirm password | මුරපදය තහවුරු කරන්න |
| 34 | By creating an account you agree to our Terms of Service and confirm you have read our Privacy Policy. You must be 18 or over. | ගිණුමක් සෑදීමෙන් ඔබ අපේ සේවා නියමයන්ට එකඟ වන අතර පෞද්ගලිකත්ව ප්‍රතිපත්තිය කියවූ බව තහවුරු කරයි. ඔබ වයස අවුරුදු 18 හෝ ඊට වැඩි විය යුතුය. |
| 35 | Sign in | පිවිසෙන්න |
| 36 | New to Easy Rent? | Easy Rent වෙත අලුත්ද? |
| 37 | Already have an account? | දැනටමත් ගිණුමක් තිබේද? |
| 38 | Create an account | ගිණුමක් සාදන්න |
| 39 | Sign in to existing account | පවතින ගිණුමට පිවිසෙන්න |
| 40 | Enter your password | ඔබේ මුරපදය ඇතුළත් කරන්න |
| 41 | Re-enter your password | මුරපදය නැවත ඇතුළත් කරන්න |
| 42 | Verifying reset link… | සබැඳිය පරීක්ෂා කරමින්… |
| 43 | Invalid reset link | සබැඳිය වලංගු නැත |
| 44 | This password reset link is missing or invalid. Please request a new link. | මුරපදය යළි සැකසීමේ මෙම සබැඳිය අසම්පූර්ණයි, නැත්නම් වලංගු නැත. කරුණාකර අලුත් සබැඳියක් ඉල්ලන්න. |
| 45 | Request a new reset link | අලුත් සබැඳියක් ඉල්ලන්න |
| 46 | Choose a new password | නව මුරපදයක් තෝරන්න |
| 47 | Your new password must be at least 8 characters long. | නව මුරපදයේ අවම වශයෙන් අකුරු 8ක් තිබිය යුතුය. |
| 48 | New password | නව මුරපදය |
| 49 | Confirm new password | නව මුරපදය තහවුරු කරන්න |
| 50 | Updating password… | මුරපදය යාවත්කාලීන කරමින්… |
| 51 | Update password | මුරපදය යාවත්කාලීන කරන්න |
| 52 | Enter a new password | නව මුරපදයක් ඇතුළත් කරන්න |
| 53 | Re-enter your new password | නව මුරපදය නැවත ඇතුළත් කරන්න |
| 54 | One moment — please try again | මොහොතක් — කරුණාකර නැවත උත්සාහ කරන්න |
| 55 | This link has expired | මෙම සබැඳිය කල් ඉකුත් වී ඇත |
| 56 | We were signing you in but hit a brief limit. Wait about a minute and tap your link again. | ඔබව පිවිසවමින් සිටියදී කෙටි සීමාවකට මුහුණ දුන්නා. විනාඩියක් පමණ රැඳී සිට ඔබේ සබැඳිය නැවත ඔබන්න. |
| 57 | Links we send over WhatsApp stop working after a while, for your security. Send us the word LINK on WhatsApp and we’ll reply with a fresh one straight away. | ඔබේ ආරක්ෂාව සඳහා, අප WhatsApp හරහා එවන සබැඳි ටික කලකට පසු ක්‍රියා නොකරයි. අපට WhatsApp එකෙන් LINK යන වචනය එවන්න — අලුත් සබැඳියක් වහාම එවන්නම්. |
| 58 | Send “LINK” on WhatsApp | WhatsApp එකෙන් “LINK” එවන්න |
| 59 | Sign in with a password instead | ඒ වෙනුවට මුරපදයෙන් පිවිසෙන්න |
| 60 | Please verify your email address to access all features. Check your inbox for the verification link. | සියලු පහසුකම් භාවිත කිරීමට ඔබේ ඊමේල් ලිපිනය තහවුරු කරන්න. තහවුරු කිරීමේ සබැඳිය ඔබේ ඊමේල් එකේ ඇත. |
| 61 | Account created successfully. Please check your email to verify your account before signing in. | ගිණුම සාර්ථකව සෑදුවා. පිවිසීමට පෙර, ගිණුම තහවුරු කිරීමට ඔබේ ඊමේල් එක බලන්න. |
| 62 | Listed via WhatsApp? | WhatsApp හරහා දැන්වීමක් පළ කළාද? |
| 63 | Send us “LINK” on WhatsApp | අපට WhatsApp එකෙන් “LINK” ලෙස එවන්න |
| 64 | We'll reply with your sign-in link — {number}. | ඔබේ පිවිසුම් සබැඳිය අපි පිළිතුරක් ලෙස එවන්නම් — {number}. |
| 65 | We'll reply with your sign-in link. | ඔබේ පිවිසුම් සබැඳිය අපි පිළිතුරක් ලෙස එවන්නම්. |

### Landlord dashboard, listing form, shared dashboard components (`lib/i18n/si/dashboard.ts`, 394)

| # | English | සිංහල |
|---|---|---|
| 1 | Create New Listing | නව දැන්වීමක් සාදන්න |
| 2 | Fill in the details about your property. Required fields are marked with * | ඔබේ නිවස ගැන විස්තර පුරවන්න. අනිවාර්ය කොටස් * ලකුණින් දක්වා ඇත |
| 3 | Basic Information | මූලික තොරතුරු |
| 4 | Start with the essential details about your property | ඔබේ නිවස ගැන අත්‍යවශ්‍ය විස්තරවලින් පටන් ගන්න |
| 5 | Title | මාතෘකාව |
| 6 | e.g., Modern 2BR Apartment in Colombo 7 | උදා: Colombo 7 හි නවීන කාමර 2ක මහල් නිවාසයක් |
| 7 | Describe your property, nearby amenities, and what makes it special… | ඔබේ නිවස, අවට පහසුකම් සහ එහි විශේෂත්වය විස්තර කරන්න… |
| 8 | Specify the size and layout of your property | ඔබේ නිවසේ ප්‍රමාණය සහ සැකැස්ම සඳහන් කරන්න |
| 9 | For rooms, this is typically 1 | කාමරයක් නම් සාමාන්‍යයෙන් 1යි |
| 10 | For rooms, enter 0 if shared bathroom | කාමරයක් නම්, නාන කාමරය පොදු නම් 0 ඇතුළත් කරන්න |
| 11 | Area (sq ft) | බිම් ප්‍රමාණය (වර්ග අඩි) |
| 12 | Total area of the property | නිවසේ මුළු බිම් ප්‍රමාණය |
| 13 | Location | ස්ථානය |
| 14 | Where is your property located? | ඔබේ නිවස පිහිටා ඇත්තේ කොහේද? |
| 15 | Address | ලිපිනය |
| 16 | Street address | වීදි ලිපිනය |
| 17 | Optional if your town is in the list below. | ඔබේ නගරය පහත ලැයිස්තුවේ ඇත්නම් අවශ්‍ය නැත. |
| 18 | Start typing to pick your town, or enter your own. | නගරය තෝරාගැනීමට ටයිප් කරන්න, නැත්නම් ඔබම ඇතුළත් කරන්න. |
| 19 | Auto (from city) | ස්වයංක්‍රීය (නගරයෙන්) |
| 20 | Left blank we derive it from the city. Set it if your town is not listed. | හිස්ව තැබුවොත් නගරයෙන් අපි එය සොයාගන්නවා. ඔබේ නගරය ලැයිස්තුවේ නැත්නම් මෙය තෝරන්න. |
| 21 | Pricing & Terms | මිල සහ කොන්දේසි |
| 22 | Set the rental price and terms | කුලිය සහ කොන්දේසි සකසන්න |
| 23 | Monthly Rent (LKR) | මාසික කුලිය (LKR) |
| 24 | Enter the monthly rental amount in LKR | මාසික කුලිය රුපියල්වලින් ඇතුළත් කරන්න |
| 25 | Price is negotiable | මිල සාකච්ඡා කළ හැක |
| 26 | Upfront payment | මුලින් ගෙවිය යුතු මුදල |
| 27 | Deposit (months) | තැන්පතුව (මාස) |
| 28 | Number of months of rent required as deposit | තැන්පතුව ලෙස ඉල්ලන කුලී මාස ගණන |
| 29 | Key money (LKR) | අත්තිකාරම් මුදල (LKR) |
| 30 | The one-off amount you take upfront, instead of a deposit | තැන්පතුවක් වෙනුවට මුලින්ම එක් වරක් ගන්නා මුදල |
| 31 | Service Charge (LKR/month) | සේවා ගාස්තුව (LKR/මසකට) |
| 32 | Utilities Included in Rent | විදුලි/ජල බිල් කුලියට ඇතුළත් |
| 33 | Check if water, electricity, and other utilities are included | ජලය, විදුලිය සහ අනෙක් බිල් කුලියට ඇතුළත් නම් සලකුණු කරන්න |
| 34 | Notice Period (days) | දැනුම්දීමේ කාලය (දින) |
| 35 | Number of days notice required before moving out | ඉවත් වීමට පෙර දැනුම් දිය යුතු දින ගණන |
| 36 | Utilities & Infrastructure | උපයෝගිතා සහ යටිතල පහසුකම් |
| 37 | Power, water, and internet connectivity | විදුලිය, ජලය සහ අන්තර්ජාල සම්බන්ධතාව |
| 38 | Type of backup power available | ඇති විදුලි බැකප් වර්ගය |
| 39 | Select source | ප්‍රභවය තෝරන්න |
| 40 | Mains | නළ ජලය |
| 41 | Primary water source for the property | නිවසේ ප්‍රධාන ජල ප්‍රභවය |
| 42 | Water Tank Size (liters) | ජල ටැංකියේ ධාරිතාව (ලීටර්) |
| 43 | Capacity of water tank if applicable | ජල ටැංකියක් ඇත්නම් එහි ධාරිතාව |
| 44 | Check if fiber internet connection is available | ෆයිබර් අන්තර්ජාල සම්බන්ධතාවක් ඇත්නම් සලකුණු කරන්න |
| 45 | Fiber ISPs (comma-separated) | ෆයිබර් සේවා සපයන්නන් (කොමා යොදා වෙන් කරන්න) |
| 46 | e.g., SLT, Dialog | උදා: SLT, Dialog |
| 47 | List available fiber internet providers | ලබාගත හැකි ෆයිබර් සේවා සපයන්නන් සඳහන් කරන්න |
| 48 | Climate & Comfort | සිසිලස සහ සුවපහසුව |
| 49 | Cooling and ventilation features | සිසිලන සහ වාතාශ්‍රය පහසුකම් |
| 50 | Total number of air conditioning units | වායුසමීකරණ යන්ත්‍ර මුළු ගණන |
| 51 | Total number of ceiling or standing fans | සිවිලිම් හෝ සිටුවන පංකා මුළු ගණන |
| 52 | Select quality | තත්ත්වය තෝරන්න |
| 53 | Overall air circulation and ventilation | සමස්ත වාත සංසරණය සහ වාතාශ්‍රය |
| 54 | Security Features | ආරක්ෂක පහසුකම් |
| 55 | Safety and security measures | ආරක්ෂක පියවර |
| 56 | Property is within a gated community or compound | නිවස ආරක්ෂිත නිවාස සංකීර්ණයක් තුළ පිහිටා ඇත |
| 57 | 24/7 security guard or security service available | පැය 24 පුරා ආරක්ෂක නිලධාරියෙක් හෝ ආරක්ෂක සේවාවක් ඇත |
| 58 | Closed-circuit television cameras installed | CCTV කැමරා සවි කර ඇත |
| 59 | Security bars on windows and doors | ජනෙල් සහ දොරවලට ආරක්ෂක ග්‍රිල් ඇත |
| 60 | Additional Features | අමතර පහසුකම් |
| 61 | Parking, pets, and other amenities | වාහන නැවැත්වීම, සුරතල් සතුන් සහ වෙනත් පහසුකම් |
| 62 | Check if parking space is available | වාහන නැවැත්වීමට ඉඩ ඇත්නම් සලකුණු කරන්න |
| 63 | Parking Spaces | වාහන නැවැත්වීමේ ඉඩ |
| 64 | Total number of parking spaces available | වාහන නැවැත්වීමේ ඉඩ මුළු ගණන |
| 65 | Check if tenants are allowed to keep pets | කුලීකරුවන්ට සුරතල් සතුන් ඇති කිරීමට ඉඩ ඇත්නම් සලකුණු කරන්න |
| 66 | Property Photos | නිවසේ ඡායාරූප |
| 67 | Visual representation helps attract more tenants | ඡායාරූප වැඩි කුලීකරුවන් ප්‍රමාණයක් ආකර්ෂණය කරගන්න උදව් වෙනවා |
| 68 | Upload Photos | ඡායාරූප උඩුගත කරන්න |
| 69 | Add photos of your property (optional). Images are automatically compressed and optimized. | ඔබේ නිවසේ ඡායාරූප එක් කරන්න (අත්‍යවශ්‍ය නැත). ඡායාරූප ස්වයංක්‍රීයව සම්පීඩනය කර සකසනවා. |
| 70 | Listing Visibility | දැන්වීමේ ප්‍රචාරණය |
| 71 | Premium options for listing visibility | දැන්වීමේ ප්‍රචාරණය සඳහා Premium විකල්ප |
| 72 | Exclusive Listing (Premium renters only) | විශේෂ දැන්වීම (Premium කුලීකරුවන්ට පමණි) |
| 73 | Only visible to Premium subscribers. Requires ops approval or Premium landlord plan. | Premium ග්‍රාහකයන්ට පමණක් පෙනේ. අපේ කණ්ඩායමේ අනුමැතිය හෝ Premium හිමිකරු සැලසුමක් අවශ්‍යයි. |
| 74 | Share on Easy Rent's social channels | Easy Rent සමාජ මාධ්‍ය ගිණුම්වල බෙදාගන්න |
| 75 | Let us post this listing to our Facebook page, Instagram and TikTok to reach more tenants. Your phone number is never included — tenants still contact you through Easy Rent. You can ask us to remove it at any time. | තවත් කුලීකරුවන් වෙත ළඟා වීමට මෙම දැන්වීම අපේ Facebook පිටුවේ, Instagram සහ TikTok හි පළ කරන්න අපට ඉඩ දෙන්න. ඔබේ දුරකථන අංකය කිසිදා ඇතුළත් නොකරයි — කුලීකරුවන් ඔබව සම්බන්ධ කරගන්නේ Easy Rent හරහාමයි. ඕනෑම වේලාවක එය ඉවත් කරන්න කියා අපෙන් ඉල්ලන්න පුළුවන්. |
| 76 | Contact Information | සම්බන්ධතා තොරතුරු |
| 77 | How can interested tenants reach you? | උනන්දු කුලීකරුවන්ට ඔබව සම්බන්ධ කරගත හැක්කේ කෙසේද? |
| 78 | Contact Numbers | දුරකථන අංක |
| 79 | Select at least one contact number to display on this listing. You can add new numbers if needed. | මෙම දැන්වීමේ පෙන්වීමට අවම වශයෙන් එක් දුරකථන අංකයක් තෝරන්න. අවශ්‍ය නම් නව අංක එක් කළ හැක. |
| 80 | Please select at least one contact number | කරුණාකර අවම වශයෙන් එක් දුරකථන අංකයක් තෝරන්න |
| 81 | Create Listing | දැන්වීම සාදන්න |
| 82 | Creating… | සාදමින්… |
| 83 | List your property in 60 seconds | තත්පර 60කින් ඔබේ නිවස පළ කරන්න |
| 84 | Six quick fields — that's it. Our team calls or WhatsApps you to confirm details and photos before it goes live. | ඉක්මන් කොටස් හයයි — එච්චරයි. දැන්වීම පළ වීමට පෙර විස්තර සහ ඡායාරූප තහවුරු කරගන්න අපේ කණ්ඩායම ඔබට කතා කරයි, නැත්නම් WhatsApp කරයි. |
| 85 | e.g., 2BR House in Nugegoda | උදා: Nugegoda හි කාමර 2ක නිවසක් |
| 86 | Street address (shown as area only until you approve) | වීදි ලිපිනය (ඔබ අනුමත කරන තුරු ප්‍රදේශය පමණක් පෙන්වයි) |
| 87 | At least 1 bedroom | අවම වශයෙන් නිදන කාමර 1ක් |
| 88 | e.g., 85000 | උදා: 85000 |
| 89 | Enter the monthly rent in LKR | මාසික කුලිය රුපියල්වලින් ඇතුළත් කරන්න |
| 90 | Contact Number | දුරකථන අංකය |
| 91 | Tenants call or WhatsApp you directly on this number. | කුලීකරුවන් මෙම අංකයට ඔබට කෙලින්ම කතා කරයි, නැත්නම් WhatsApp කරයි. |
| 92 | Please add or select at least one contact number | කරුණාකර අවම වශයෙන් එක් දුරකථන අංකයක් එක් කරන්න හෝ තෝරන්න |
| 93 | Submit my listing | මගේ දැන්වීම යොමු කරන්න |
| 94 | No views in the last {days} days | පසුගිය දින {days} තුළ නැරඹුම් නැත |
| 95 | <b>{n}</b> view in the last 7 days<muted> · {total} in {days}</muted> | පසුගිය දින 7 තුළ නැරඹුම් <b>{n}</b><muted> · දින {days}කදී {total}</muted> |
| 96 | <b>{n}</b> views in the last 7 days<muted> · {total} in {days}</muted> | පසුගිය දින 7 තුළ නැරඹුම් <b>{n}</b><muted> · දින {days}කදී {total}</muted> |
| 97 | Activity Log | ක්‍රියාකාරකම් සටහන |
| 98 | Recent Activity | මෑත ක්‍රියාකාරකම් |
| 99 | A record of all significant actions across listings, leads, and users. | දැන්වීම්, කුලීකරු ඉල්ලීම් සහ පරිශීලකයන් සම්බන්ධ සියලු වැදගත් ක්‍රියාවන්ගේ සටහනක්. |
| 100 | No activity yet | තවම ක්‍රියාකාරකම් නැත |
| 101 | Actions on listings, leads, and users will appear here as they happen. | දැන්වීම්, කුලීකරු ඉල්ලීම් සහ පරිශීලකයන් සම්බන්ධ ක්‍රියාවන් සිදු වන විට මෙහි පෙන්වයි. |
| 102 | Analytics | විශ්ලේෂණ |
| 103 | Rent comparison, listing performance, and portfolio insights are available on Pro and Agency plans. | කුලී සංසන්දනය, දැන්වීම්වල ප්‍රගතිය සහ ඔබේ සියලු දැන්වීම් පිළිබඳ විශ්ලේෂණ Pro සහ Agency සැලසුම්වල ලබාගත හැක. |
| 104 | Rent comparison, listing performance, and portfolio insights aren’t available on your account yet. | කුලී සංසන්දනය, දැන්වීම්වල ප්‍රගතිය සහ ඔබේ සියලු දැන්වීම් පිළිබඳ විශ්ලේෂණ තවම ඔබේ ගිණුමට ලබාදී නැත. |
| 105 | View counts for each of your listings are on your listings page. | ඔබේ එක් එක් දැන්වීමේ නැරඹුම් ගණන දැන්වීම් පිටුවේ ඇත. |
| 106 | Open listings page | දැන්වීම් පිටුව විවෘත කරන්න |
| 107 | Upgrade to Pro | Pro වෙත මාරු වන්න |
| 108 | Create a listing to see your analytics. | විශ්ලේෂණ බැලීමට දැන්වීමක් සාදන්න. |
| 109 | Rent comparison, performance, and portfolio insights | කුලී සංසන්දනය, ප්‍රගතිය සහ ඔබේ දැන්වීම් පිළිබඳ විශ්ලේෂණ |
| 110 | Total Listings | මුළු දැන්වීම් |
| 111 | Active | සක්‍රිය |
| 112 | Pending | අනුමැතිය බලාපොරොත්තුවෙන් |
| 113 | Expiring Soon | ඉක්මනින් කල් ඉකුත් වන |
| 114 | Listing Insights | දැන්වීම් පිළිබඳ විශ්ලේෂණ |
| 115 | {n}BR in {city} | {city} හි කාමර {n}ක |
| 116 | Similar {n}BR in {city}: avg LKR {avg} across {count} listings. Yours: LKR {yours} | {city} හි කාමර {n}ක සමාන දැන්වීම් {count}ක සාමාන්‍ය කුලිය LKR {avg}. ඔබේ කුලිය: LKR {yours} |
| 117 | below market {pct}% | වෙළඳපොළට වඩා {pct}% අඩුයි |
| 118 | below market | වෙළඳපොළට වඩා අඩුයි |
| 119 | above market {pct}% | වෙළඳපොළට වඩා {pct}% වැඩියි |
| 120 | above market | වෙළඳපොළට වඩා වැඩියි |
| 121 | at market | වෙළඳපොළ මට්ටමේ |
| 122 | Not enough {n}BR listings in {city} yet to compare | සංසන්දනය කිරීමට තරම් {city} හි කාමර {n}ක දැන්වීම් තවම නැත |
| 123 | · yours is below the new average | · ඔබේ කුලිය නව සාමාන්‍යයට වඩා අඩුයි |
| 124 | {shown} appearances in search → {opened} opened | සෙවුම්වල {shown} වරක් පෙන්වුණා → {opened} වරක් විවෘත කළා |
| 125 | → {n} contacted | → {n} වරක් සම්බන්ධ වුණා |
| 126 | {total} total views · {week} in last 7 days | මුළු නැරඹුම් {total} · පසුගිය දින 7 තුළ {week} |
| 127 | from {n} person | {n} දෙනෙකුගෙන් |
| 128 | from {n} people | {n} දෙනෙකුගෙන් |
| 129 | Beats {pct}% of similar listings | සමාන දැන්වීම්වලින් {pct}%කට වඩා ඉදිරියෙන් |
| 130 | {n} contact tap | සම්බන්ධ වීමට {n} වරක් ඔබා ඇත |
| 131 | {n} contact taps | සම්බන්ධ වීමට {n} වරක් ඔබා ඇත |
| 132 | {calls} call · {wa} WhatsApp | ඇමතුම් {calls} · WhatsApp {wa} |
| 133 | {n} in last 7 days | පසුගිය දින 7 තුළ {n} |
| 134 | {pct}% of views | නැරඹුම්වලින් {pct}% |
| 135 | Expires | කල් ඉකුත් වන්නේ |
| 136 | No listings yet. Create one to see analytics. | තවම දැන්වීම් නැත. විශ්ලේෂණ බැලීමට දැන්වීමක් සාදන්න. |
| 137 | Create listing | දැන්වීම සාදන්න |
| 138 | Business Account | ව්‍යාපාරික ගිණුම |
| 139 | Self-serve business accounts (for brokerages managing multiple landlords' properties) aren't turned on yet. Contact support if you manage more than one landlord's listings and want early access. | ඔබම සාදාගත හැකි ව්‍යාපාරික ගිණුම් (හිමිකරුවන් කිහිප දෙනෙකුගේ නිවාස කළමනාකරණය කරන තැරැව් ආයතන සඳහා) තවම සක්‍රිය කර නැත. ඔබ හිමිකරුවන් එකකට වඩා වැඩි ගණනකගේ දැන්වීම් කළමනාකරණය කරන්නේ නම් සහ කලින්ම ප්‍රවේශය අවශ්‍ය නම්, අපේ සහාය කණ්ඩායම අමතන්න. |
| 140 | Create a business account to manage listings for a brokerage or a portfolio of properties under one name, with team members who can help manage them. | තැරැව් ආයතනයක හෝ නිවාස රැසක දැන්වීම් එකම නමක් යටතේ, කණ්ඩායම් සාමාජිකයන්ගේ සහාය ඇතිව කළමනාකරණය කිරීමට ව්‍යාපාරික ගිණුමක් සාදන්න. |
| 141 | Verified business account · Your role: {role} | තහවුරු කළ ව්‍යාපාරික ගිණුම · ඔබේ භූමිකාව: {role} |
| 142 | Not yet verified · Your role: {role} | තවම තහවුරු කර නැත · ඔබේ භූමිකාව: {role} |
| 143 | Team members | කණ්ඩායම් සාමාජිකයන් |
| 144 | Invite a team member | කණ්ඩායම් සාමාජිකයෙකුට ආරාධනා කරන්න |
| 145 | Team member added. | කණ්ඩායම් සාමාජිකයා එක් කළා. |
| 146 | Removing… | ඉවත් කරමින්… |
| 147 | Failed to create business account | ව්‍යාපාරික ගිණුම සෑදීමට නොහැකි විය |
| 148 | Failed to invite team member | කණ්ඩායම් සාමාජිකයාට ආරාධනා කිරීමට නොහැකි විය |
| 149 | Remove this team member? | මෙම කණ්ඩායම් සාමාජිකයා ඉවත් කරන්නද? |
| 150 | Failed to remove team member | කණ්ඩායම් සාමාජිකයා ඉවත් කිරීමට නොහැකි විය |
| 151 | Copied | පිටපත් කළා |
| 152 | Copy | පිටපත් කරන්න |
| 153 | Copy connector URL | connector URL එක පිටපත් කරන්න |
| 154 | Connected apps | සම්බන්ධ කළ යෙදුම් |
| 155 | Connect Claude (or any app that supports MCP) to your Easy Rent account to search rentals, manage your listings and check how they are doing — just by asking. | Claude (හෝ MCP සහාය දක්වන ඕනෑම යෙදුමක්) ඔබේ Easy Rent ගිණුමට සම්බන්ධ කරන්න — එවිට ඉල්ලීමෙන් පමණක් කුලී නිවාස සොයන්න, ඔබේ දැන්වීම් කළමනාකරණය කරන්න සහ ඒවා කොහොමද යන්නේ කියා බලන්න පුළුවන්. |
| 156 | Connect Claude | Claude සම්බන්ධ කරන්න |
| 157 | Connecting new apps is switched off at the moment. Existing connections are kept. | අලුත් යෙදුම් සම්බන්ධ කිරීම මේ මොහොතේ නවතා ඇත. දැනට ඇති සම්බන්ධතා එලෙසම පවතී. |
| 158 | In Claude, open <b>Settings → Connectors</b> and choose <b>Add custom connector</b>. | Claude හි <b>Settings → Connectors</b> විවෘත කර <b>Add custom connector</b> තෝරන්න. |
| 159 | Name it <b>Easy Rent</b> and paste this URL: | එයට <b>Easy Rent</b> ලෙස නම් කර මෙම URL එක paste කරන්න: |
| 160 | Click <b>Connect</b>, sign in to Easy Rent if asked, and approve. You choose what it may do. | <b>Connect</b> ඔබන්න, ඉල්ලුවොත් Easy Rent වෙත පිවිස, අනුමත කරන්න. එයට කළ හැකි දේ තීරණය කරන්නේ ඔබයි. |
| 161 | Then try: “Find me a 2-bedroom house in Nugegoda under LKR 80,000 with a generator” or “How are my listings doing this week?” | ඉන්පසු මෙසේ අසා බලන්න: “Nugegoda හි LKR 80,000ට අඩු, generator එකක් ඇති කාමර 2ක නිවසක් සොයා දෙන්න” හෝ “මේ සතියේ මගේ දැන්වීම් කොහොමද?” |
| 162 | Your connections | ඔබේ සම්බන්ධතා |
| 163 | No apps are connected to your account. | ඔබේ ගිණුමට කිසිම යෙදුමක් සම්බන්ධ කර නැත. |
| 164 | Unnamed app | නමක් නැති යෙදුම |
| 165 | via {host} | {host} හරහා |
| 166 | Can: | කළ හැකි දේ: |
| 167 | Connected | සම්බන්ධ කළේ |
| 168 | Last used | අවසන් වරට භාවිත කළේ |
| 169 | Disconnect | විසන්ධි කරන්න |
| 170 | read | කියවීම |
| 171 | make changes | වෙනස්කම් කිරීම |
| 172 | back office | කාර්යාල පද්ධතිය |
| 173 | Profile URL | පැතිකඩ URL |
| 174 | Your sharable landlord portfolio. Share this link to showcase your listings. | ඔබේ දැන්වීම් සියල්ල පෙන්වන පිටුව. ඔබේ දැන්වීම් පෙන්වීමට මෙම සබැඳිය බෙදාගන්න. |
| 175 | Open | විවෘත කරන්න |
| 176 | Custom URL (one-time) | අභිරුචි URL (එක් වරක් පමණි) |
| 177 | Claim a custom URL like easyrent.lk/prime-lands. Letters, numbers, and hyphens only. 3–30 characters. | easyrent.lk/prime-lands වැනි අභිරුචි URL එකක් ලබාගන්න. ඉංග්‍රීසි අකුරු, ඉලක්කම් සහ hyphen (-) පමණි. අකුරු 3–30. |
| 178 | Claim | ලබාගන්න |
| 179 | Custom URL set successfully! | අභිරුචි URL එක සාර්ථකව සැකසුවා! |
| 180 | Custom URLs are a Premium feature. Upgrade to Premium to get a personalized profile link. | අභිරුචි URL යනු Premium පහසුකමකි. ඔබටම වෙන්වූ පැතිකඩ සබැඳියක් ලබාගැනීමට Premium වෙත මාරු වන්න. |
| 181 | Custom URLs aren’t available for your account yet. | අභිරුචි URL තවම ඔබේ ගිණුමට ලබාදී නැත. |
| 182 | General Settings | සාමාන්‍ය සැකසුම් |
| 183 | Account Information | ගිණුමේ තොරතුරු |
| 184 | Save Changes | වෙනස්කම් සුරකින්න |
| 185 | Security & Privacy | ආරක්ෂාව සහ පෞද්ගලිකත්වය |
| 186 | Manage your password, security settings, and account deletion. | ඔබේ මුරපදය, ආරක්ෂක සැකසුම් සහ ගිණුම මකාදැමීම කළමනාකරණය කරන්න. |
| 187 | Go to Security Settings | ආරක්ෂක සැකසුම් වෙත යන්න |
| 188 | Enter your name | ඔබේ නම ඇතුළත් කරන්න |
| 189 | Failed to set custom URL | අභිරුචි URL එක සැකසීමට නොහැකි විය |
| 190 | Something went wrong | යම් දෙයක් වැරදුණා |
| 191 | Toggle sidebar | පැති මෙනුව පෙන්වන්න/සඟවන්න |
| 192 | Overview | දළ විශ්ලේෂණය |
| 193 | Listings | දැන්වීම් |
| 194 | Saved Alerts | සුරැකි දැනුම්දීම් |
| 195 | Settings | සැකසුම් |
| 196 | Security | ආරක්ෂාව |
| 197 | Claiming… | ලබාගනිමින්… |
| 198 | Claim this lead | මෙම ඉල්ලීම ලබාගන්න |
| 199 | Failed to claim lead | ඉල්ලීම ලබාගැනීමට නොහැකි විය |
| 200 | Leads | කුලීකරු ඉල්ලීම් |
| 201 | Lead routing isn't turned on yet. | කුලීකරු ඉල්ලීම් බෙදාහැරීම තවම සක්‍රිය කර නැත. |
| 202 | Leads are visible to members of a business account. Create one first. | කුලීකරු ඉල්ලීම් පෙනෙන්නේ ව්‍යාපාරික ගිණුමක සාමාජිකයන්ට පමණි. මුලින්ම එකක් සාදන්න. |
| 203 | Renter requirements posted through Easy Rent. First to claim gets the contact details — claiming is first-come, not exclusive beyond that. | Easy Rent හරහා කුලීකරුවන් පළ කළ අවශ්‍යතා. මුලින්ම ලබාගන්නා අයට සම්බන්ධතා විස්තර ලැබේ — එය මුලින් එන අයට පමණි; ඉන් ඔබ්බට සුවිශේෂී අයිතියක් නැත. |
| 204 | No open leads right now. | දැනට විවෘත කුලීකරු ඉල්ලීම් නැත. |
| 205 | Price range: LKR {min} – {max} | මිල පරාසය: LKR {min} – {max} |
| 206 | Archiving… | සංරක්ෂණය කරමින්… |
| 207 | Archive Listing | දැන්වීම සංරක්ෂණය කරන්න |
| 208 | Failed to archive listing | දැන්වීම සංරක්ෂණය කිරීමට නොහැකි විය |
| 209 | Are you sure you want to archive this listing? It will no longer be visible to the public. | මෙම දැන්වීම සංරක්ෂණය කිරීමට ඔබට විශ්වාසද? එවිට එය තවදුරටත් කාටවත් නොපෙනේ. |
| 210 | Archive | සංරක්ෂණය කරන්න |
| 211 | Error | දෝෂයක් |
| 212 | Back to my listings | මගේ දැන්වීම් වෙත ආපසු |
| 213 | This listing is already removed | මෙම දැන්වීම දැනටමත් ඉවත් කර ඇත |
| 214 | Remove this listing? | මෙම දැන්වීම ඉවත් කරන්නද? |
| 215 | It is no longer visible to tenants. Contact us if you would like it back. | එය තවදුරටත් කුලීකරුවන්ට නොපෙනේ. එය නැවත අවශ්‍ය නම් අපව අමතන්න. |
| 216 | It will stop appearing to tenants straight away. Tell us within 30 days if you change your mind and we can restore it. | එය වහාම කුලීකරුවන්ට පෙනීම නවතී. ඔබේ අදහස වෙනස් වුවහොත් දින 30ක් ඇතුළත අපට කියන්න — අපට එය නැවත ලබාදිය හැක. |
| 217 | Keep it — edit instead | තබාගන්න — ඒ වෙනුවට සංස්කරණය කරන්න |
| 218 | Yes, remove it | ඔව්, ඉවත් කරන්න |
| 219 | Deleting… | මකමින්… |
| 220 | Delete Permanently | සදහටම මකන්න |
| 221 | Failed to delete listing | දැන්වීම මැකීමට නොහැකි විය |
| 222 | Delete Listing | දැන්වීම මකන්න |
| 223 | Are you sure you want to permanently delete this listing? This action cannot be undone. | මෙම දැන්වීම සදහටම මකා දැමීමට ඔබට විශ්වාසද? මෙය ආපසු හැරවිය නොහැක. |
| 224 | Yes, Delete | ඔව්, මකන්න |
| 225 | Final Confirmation | අවසාන තහවුරු කිරීම |
| 226 | This will permanently delete the listing and all associated data. Are you absolutely sure? | මෙමගින් දැන්වීම සහ ඊට අදාළ සියලු දත්ත සදහටම මැකේ. ඔබට සම්පූර්ණයෙන්ම විශ්වාසද? |
| 227 | Yes, Delete Permanently | ඔව්, සදහටම මකන්න |
| 228 | Failed to update listing | දැන්වීම යාවත්කාලීන කිරීමට නොහැකි විය |
| 229 | Update Listing | දැන්වීම යාවත්කාලීන කරන්න |
| 230 | Update the details about your property. Required fields are marked with * | ඔබේ නිවසේ විස්තර යාවත්කාලීන කරන්න. අනිවාර්ය කොටස් * ලකුණින් දක්වා ඇත |
| 231 | Monthly rent in LKR. Leave empty to show “Price on request”. | මාසික කුලිය රුපියල්වලින්. “ඉල්ලීමෙන් මිල” ලෙස පෙන්වීමට හිස්ව තබන්න. |
| 232 | Updating… | යාවත්කාලීන කරමින්… |
| 233 | Back to Listings | දැන්වීම් වෙත ආපසු |
| 234 | Review Listing | දැන්වීම සමාලෝචනය කරන්න |
| 235 | Edit Listing | දැන්වීම සංස්කරණය කරන්න |
| 236 | Edit Details | විස්තර සංස්කරණය කරන්න |
| 237 | {n} Bedroom | කාමර {n} |
| 238 | {n} Bedrooms | කාමර {n} |
| 239 | {n} Bathroom | නාන කාමර {n} |
| 240 | {n} Bathrooms | නාන කාමර {n} |
| 241 | Rent | කුලිය |
| 242 | New | අලුත් |
| 243 | Changed | වෙනස් කළා |
| 244 | ⚠️ Owner must SMS/WhatsApp Platform Support to verify this number | ⚠️ මෙම අංකය තහවුරු කිරීමට හිමිකරු අපේ සහාය කණ්ඩායමට SMS හෝ WhatsApp කළ යුතුය |
| 245 | ⚠️ This contact number was modified and needs re-verification | ⚠️ මෙම දුරකථන අංකය වෙනස් කර ඇති බැවින් නැවත තහවුරු කළ යුතුය |
| 246 | Paid Visibility | ගෙවා ලබාගන්නා ප්‍රචාරණය |
| 247 | Visibility | ප්‍රචාරණය |
| 248 | Activate after payment confirmation | ගෙවීම තහවුරු කළ පසු සක්‍රිය කරන්න |
| 249 | Listing Status | දැන්වීමේ තත්ත්වය |
| 250 | Your listing is pending approval. The operations team will review and activate it soon. | ඔබේ දැන්වීම අනුමැතිය බලාපොරොත්තුවෙන් පවතී. අපේ කණ්ඩායම ඉක්මනින් එය සමාලෝචනය කර සක්‍රිය කරනු ඇත. |
| 251 | Rejected on | ප්‍රතික්ෂේප කළ දිනය |
| 252 | Request Re-Review | නැවත සමාලෝචනය ඉල්ලන්න |
| 253 | Once you've updated your listing according to the feedback above, click the button below to request a re-review. | ඉහත අදහස් අනුව ඔබේ දැන්වීම යාවත්කාලීන කළ පසු, නැවත සමාලෝචනය ඉල්ලීමට පහත බොත්තම ඔබන්න. |
| 254 | Danger Zone | අවදානම් කලාපය |
| 255 | Requesting… | ඉල්ලමින්… |
| 256 | Failed to update status | තත්ත්වය යාවත්කාලීන කිරීමට නොහැකි විය |
| 257 | Done — your listing is coming off our social media. | හරි — ඔබේ දැන්වීම අපේ සමාජ මාධ්‍යවලින් ඉවත් කරමින් පවතී. |
| 258 | The Facebook post has been deleted. | Facebook පළ කිරීම මකා දමා ඇත. |
| 259 | {platforms} does not allow apps to delete posts, so our team is removing it by hand — usually within a day. | {platforms} යෙදුම්වලට පළ කිරීම් මකන්න ඉඩ නොදෙන නිසා, අපේ කණ්ඩායම එය අතින් ඉවත් කරනවා — සාමාන්‍යයෙන් දිනයක් ඇතුළත. |
| 260 | {platforms} do not allow apps to delete posts, so our team is removing them by hand — usually within a day. | {platforms} යෙදුම්වලට පළ කිරීම් මකන්න ඉඩ නොදෙන නිසා, අපේ කණ්ඩායම ඒවා අතින් ඉවත් කරනවා — සාමාන්‍යයෙන් දිනයක් ඇතුළත. |
| 261 | Where we shared your listing | අපි ඔබේ දැන්වීම බෙදාගත් තැන් |
| 262 | Your listing on our social media | අපේ සමාජ මාධ්‍යවල ඔබේ දැන්වීම |
| 263 | These are posts on <b>Easy Rent’s own</b> accounts. Your phone number is never included — tenants still reach you through Easy Rent. | මේවා <b>Easy Rent හි ම</b> ගිණුම්වල පළ කිරීම්. ඒවායේ ඔබේ දුරකථන අංකය කිසිදා ඇතුළත් නොවේ — කුලීකරුවන් ඔබව සම්බන්ධ කරගන්නේ Easy Rent හරහාමයි. |
| 264 | View post | පළ කිරීම බලන්න |
| 265 | posted (link not available) | පළ කළා (සබැඳිය නොමැත) |
| 266 | Your listing is no longer on our social media. | ඔබේ දැන්වීම තවදුරටත් අපේ සමාජ මාධ්‍යවල නැත. |
| 267 | Your listing has not been shared on our social media. | ඔබේ දැන්වීම අපේ සමාජ මාධ්‍යවල බෙදාගෙන නැත. |
| 268 | Want it taken down? | එය ඉවත් කරන්න ඕනද? |
| 269 | This removes only the posts on our social accounts. <b>Your listing stays live on Easy Rent</b> and tenants can still find it. | මෙමගින් ඉවත් වන්නේ අපේ සමාජ මාධ්‍ය ගිණුම්වල පළ කිරීම් පමණි. <b>ඔබේ දැන්වීම Easy Rent හි දිගටම පවතී</b>, කුලීකරුවන්ට එය තවමත් සොයාගත හැක. |
| 270 | Facebook comes down straight away. Instagram and TikTok don’t let apps delete posts, so our team removes those by hand — usually within a day. | Facebook පළ කිරීම වහාම ඉවත් වේ. Instagram සහ TikTok යෙදුම්වලට පළ කිරීම් මකන්න ඉඩ නොදෙන නිසා, අපේ කණ්ඩායම ඒවා අතින් ඉවත් කරනවා — සාමාන්‍යයෙන් දිනයක් ඇතුළත. |
| 271 | Yes, take it off social media | ඔව්, සමාජ මාධ්‍යවලින් ඉවත් කරන්න |
| 272 | Archive listing | දැන්වීම සංරක්ෂණය කරන්න |
| 273 | Delete listing | දැන්වීම මකන්න |
| 274 | Submitted! | යැව්වා! |
| 275 | Your listing is in — add photos now so it goes live faster. Our team reviews it shortly. | ඔබේ දැන්වීම ලැබුණා — එය ඉක්මනින් පළ වීමට දැන්ම ඡායාරූප එක් කරන්න. අපේ කණ්ඩායම ඉක්මනින් එය සමාලෝචනය කරනු ඇත. |
| 276 | Add photos to this listing | මෙම දැන්වීමට ඡායාරූප එක් කරන්න |
| 277 | View my listings | මගේ දැන්වීම් බලන්න |
| 278 | Have photos and full details ready? | ඡායාරූප සහ සම්පූර්ණ විස්තර සූදානම්ද? |
| 279 | Switch to the full form → | සම්පූර්ණ පෝරමයට මාරු වන්න → |
| 280 | In a hurry? | ඉක්මන්ද? |
| 281 | Use the 60-second form → | තත්පර 60ක පෝරමය භාවිත කරන්න → |
| 282 | Six fields and you’re done — we confirm the details and photos with you before it goes live. Your answers are kept if you switch. | කොටස් හයක් පුරවූ පසු වැඩේ ඉවරයි — පළ කිරීමට පෙර අපි ඔබ සමඟ විස්තර සහ ඡායාරූප තහවුරු කරගන්නවා. පෝරමය මාරු කළත් ඔබේ පිළිතුරු නොමැකේ. |
| 283 | Every detail up front, photos included. Your answers are kept if you switch. | ඡායාරූප ඇතුළුව සියලු විස්තර එකවර. පෝරමය මාරු කළත් ඔබේ පිළිතුරු නොමැකේ. |
| 284 | Looks like this address is already listed — check your dashboard for the existing listing. | මෙම ලිපිනය දැනටමත් පළ කර ඇති බව පෙනේ — පවතින දැන්වීම ඔබේ පාලක පුවරුවේ බලන්න. |
| 285 | Failed to create listing | දැන්වීම සෑදීමට නොහැකි විය |
| 286 | Quick (60 sec) | ඉක්මන් (තත්පර 60) |
| 287 | Full details | සම්පූර්ණ විස්තර |
| 288 | Listing form depth | පෝරමයේ විස්තර මට්ටම |
| 289 | Business Account: | ව්‍යාපාරික ගිණුම: |
| 290 | This listing will be tracked under your business account. | මෙම දැන්වීම ඔබේ ව්‍යාපාරික ගිණුම යටතේ සටහන් වේ. |
| 291 | Listings Management | දැන්වීම් කළමනාකරණය |
| 292 | New Listing | නව දැන්වීම |
| 293 | Listing removed | දැන්වීම ඉවත් කළා |
| 294 | It is no longer visible to tenants. Changed your mind? Contact us within 30 days and we can restore it. | එය තවදුරටත් කුලීකරුවන්ට නොපෙනේ. අදහස වෙනස් වුණාද? දින 30ක් ඇතුළත අපව අමතන්න — අපට එය නැවත ලබාදිය හැක. |
| 295 | Review | සමාලෝචනය |
| 296 | Create First Listing | පළමු දැන්වීම සාදන්න |
| 297 | Dashboard Overview | පාලක පුවරුවේ දළ විශ්ලේෂණය |
| 298 | Quick Actions | ඉක්මන් ක්‍රියා |
| 299 | Use the navigation menu to manage listings. | දැන්වීම් කළමනාකරණය කිරීමට මෙනුව භාවිත කරන්න. |
| 300 | No listings yet | තවම දැන්වීම් නැත |
| 301 | Add your first property and tenants can call or WhatsApp you directly. | ඔබේ පළමු දේපළ එක් කරන්න — එවිට කුලීකරුවන්ට ඔබට සෘජුවම කතා කරන්න හෝ WhatsApp කරන්න පුළුවන්. |
| 302 | List your property — free | ඔබේ දේපළ පළ කරන්න — නොමිලේ |
| 303 | {n} total | මුළු {n} |
| 304 | Awaiting Review | සමාලෝචනය බලාපොරොත්තුවෙන් |
| 305 | We check these before they go live | පළ වීමට පෙර අපි මේවා පරීක්ෂා කරනවා |
| 306 | Nothing waiting | කිසිවක් බලාපොරොත්තුවෙන් නැත |
| 307 | Expiring in 7 Days | දින 7කින් කල් ඉකුත් වන |
| 308 | Renew to stay in search | සෙවුම්වල දිගටම පෙනීමට අලුත් කරන්න |
| 309 | Nothing expiring soon | ඉක්මනින් කල් ඉකුත් වන දැන්වීම් නැත |
| 310 | Saved Search Alerts | සුරැකි සෙවුම් දැනුම්දීම් |
| 311 | {n} of {max} saved alerts | සුරැකි දැනුම්දීම් {max}න් {n}ක් |
| 312 | Add from listings | දැන්වීම් පිටුවෙන් එක් කරන්න |
| 313 | No saved search alerts yet | තවම සුරැකි සෙවුම් දැනුම්දීම් නැත |
| 314 | Browse listings, apply filters, and click "Save this search" to get alerts when new properties match. | දැන්වීම් බලා, පෙරහන් යොදා, "මෙම සෙවුම සුරකින්න" ඔබන්න — ගැළපෙන අලුත් නිවාස ආ විට ඔබට දැනුම් දෙන්නම්. |
| 315 | Email alerts on | ඊමේල් දැනුම්දීම් සක්‍රියයි |
| 316 | Email alerts off | ඊමේල් දැනුම්දීම් අක්‍රියයි |
| 317 | WhatsApp on | WhatsApp සක්‍රියයි |
| 318 | Upgrade to Premium for unlimited saved alerts. | අසීමිත සුරැකි දැනුම්දීම් සඳහා Premium වෙත මාරු වන්න. |
| 319 | Premium | Premium සැලසුම |
| 320 | Security Settings | ආරක්ෂක සැකසුම් |
| 321 | Current Password | වත්මන් මුරපදය |
| 322 | New Password | නව මුරපදය |
| 323 | Confirm New Password | නව මුරපදය තහවුරු කරන්න |
| 324 | Update Password | මුරපදය යාවත්කාලීන කරන්න |
| 325 | Delete Account | ගිණුම මකන්න |
| 326 | Warning: This action cannot be undone | අවවාදයයි: මෙය ආපසු හැරවිය නොහැක |
| 327 | Deleting your account will permanently remove all your data including: | ඔබේ ගිණුම මැකීමෙන් පහත ඇතුළු ඔබේ සියලු දත්ත සදහටම ඉවත් වේ: |
| 328 | Your profile information | ඔබේ පැතිකඩ තොරතුරු |
| 329 | All your listings (if you're a landlord) | ඔබේ සියලු දැන්වීම් (ඔබ හිමිකරුවෙකු නම්) |
| 330 | All your saved searches | ඔබේ සියලු සුරැකි සෙවුම් |
| 331 | Your viewing requests | ඔබේ නිවාස බැලීමේ ඉල්ලීම් |
| 332 | You will be signed out immediately and will not be able to recover your account. | ඔබව වහාම ඉවත් කරනු ලබන අතර, ඔබේ ගිණුම නැවත ලබාගත නොහැක. |
| 333 | Delete My Account | මගේ ගිණුම මකන්න |
| 334 | Confirm Password | මුරපදය තහවුරු කරන්න |
| 335 | Enter your current password to confirm account deletion | ගිණුම මැකීම තහවුරු කිරීමට ඔබේ වත්මන් මුරපදය ඇතුළත් කරන්න |
| 336 | Permanently Delete Account | ගිණුම සදහටම මකන්න |
| 337 | Enter your password to confirm | තහවුරු කිරීමට ඔබේ මුරපදය ඇතුළත් කරන්න |
| 338 | OK | හරි |
| 339 | Renewing… | අලුත් කරමින්… |
| 340 | Renew all {n} expiring | කල් ඉකුත් වන දැන්වීම් {n}ම අලුත් කරන්න |
| 341 | Failed to renew | අලුත් කිරීමට නොහැකි විය |
| 342 | Processing… | සකසමින්… |
| 343 | No contact numbers available. Add one below. | දුරකථන අංක කිසිවක් නැත. පහතින් එකක් එක් කරන්න. |
| 344 | Opening WhatsApp… | WhatsApp විවෘත කරමින්… |
| 345 | Verify on WhatsApp | WhatsApp හරහා තහවුරු කරන්න |
| 346 | Add New Contact Number | නව දුරකථන අංකයක් එක් කරන්න |
| 347 | Phone Number | දුරකථන අංකය |
| 348 | Label (Optional) | නම්පත (අත්‍යවශ්‍ය නැත) |
| 349 | Available on WhatsApp | WhatsApp හරහා සම්බන්ධ විය හැක |
| 350 | Adding… | එක් කරමින්… |
| 351 | Failed to add contact number | දුරකථන අංකය එක් කිරීමට නොහැකි විය |
| 352 | {phone} was added. Tap "Verify on WhatsApp" next to it to get the Verified badge — it opens WhatsApp with a code already typed, and you just press send from that phone. | {phone} එක් කළා. තහවුරු කළ ලාංඡනය ලබාගැනීමට එය අසල ඇති "WhatsApp හරහා තහවුරු කරන්න" ඔබන්න — කේතයක් දැනටමත් ටයිප් කළ WhatsApp විවෘත වේ; එම දුරකථනයෙන් send ඔබන්න පමණයි තිබෙන්නේ. |
| 353 | {phone} was added. | {phone} එක් කළා. |
| 354 | Could not start verification | තහවුරු කිරීම ආරම්භ කළ නොහැකි විය |
| 355 | WhatsApp should now be open with a code ready to send. Press send from {phone} — that is what proves the number is yours. You'll get a confirmation back in the chat. If WhatsApp didn't open, message {code} to our support number from that phone. | දැන් යැවීමට සූදානම් කේතයක් සමඟ WhatsApp විවෘත වී තිබිය යුතුය. {phone} අංකයෙන් send ඔබන්න — අංකය ඔබේ බව ඔප්පු වන්නේ එමගිනි. තහවුරු කිරීමේ පණිවිඩයක් chat එකට ලැබේවි. WhatsApp විවෘත නොවූයේ නම්, එම දුරකථනයෙන් {code} අපේ සහාය අංකයට එවන්න. |
| 356 | Failed to update contact number | දුරකථන අංකය යාවත්කාලීන කිරීමට නොහැකි විය |
| 357 | e.g., Primary, Office, Mobile | උදා: ප්‍රධාන, කාර්යාලය, ජංගම |
| 358 | Contact Number Added | දුරකථන අංකය එක් කළා |
| 359 | Compressing and uploading… | සම්පීඩනය කර උඩුගත කරමින්… |
| 360 | Max {max} images, up to {mb}MB each. Images will be automatically optimized. Or copy an image and press Ctrl+V / ⌘V to paste it here. | උපරිම ඡායාරූප {max}ක්, එක එකක් {mb}MB දක්වා. ඡායාරූප ස්වයංක්‍රීයව ප්‍රශස්ත කෙරේ. නැත්නම් ඡායාරූපයක් copy කර Ctrl+V / ⌘V ඔබා මෙහි paste කරන්න. |
| 361 | No images uploaded yet | තවම ඡායාරූප උඩුගත කර නැත |
| 362 | Click the button above to upload property photos | නිවසේ ඡායාරූප උඩුගත කිරීමට ඉහත බොත්තම ඔබන්න |
| 363 | {file} is too large to upload | {file} උඩුගත කිරීමට ප්‍රමාණය වැඩියි |
| 364 | {file} could not be uploaded. Please try again. | {file} උඩුගත කළ නොහැකි විය. නැවත උත්සාහ කරන්න. |
| 365 | {file} could not be uploaded | {file} උඩුගත කළ නොහැකි විය |
| 366 | You can only upload a maximum of {n} images | උඩුගත කළ හැක්කේ උපරිම ඡායාරූප {n}ක් පමණි |
| 367 | {file} is not an image file | {file} ඡායාරූප ගොනුවක් නොවේ |
| 368 | {file} is larger than {mb}MB | {file} {mb}MB ට වඩා විශාලයි |
| 369 | Failed to upload images | ඡායාරූප උඩුගත කිරීමට නොහැකි විය |
| 370 | Property image {n} | නිවසේ ඡායාරූපය {n} |
| 371 | Mark all read | සියල්ල කියවූ ලෙස සලකුණු කරන්න |
| 372 | Mark as read | කියවූ ලෙස සලකුණු කරන්න |
| 373 | Performance reports | ප්‍රගති වාර්තා |
| 374 | We send a short summary to your WhatsApp — views, how you compare, and what to fix. You can also reply <b>STOP</b> to any report to turn them off. | අපි ඔබේ WhatsApp එකට කෙටි සාරාංශයක් එවනවා — නැරඹුම්, අනෙක් දැන්වීම් සමඟ සැසඳීම සහ නිවැරදි කළ යුතු දේ. ඕනෑම වාර්තාවකට <b>STOP</b> ලෙස පිළිතුරු දී ඒවා නවත්වන්නත් පුළුවන්. |
| 375 | Daily reports are part of the paid plans. We'll keep sending you the weekly summary, and switch you to daily as soon as you upgrade. | දෛනික වාර්තා ලැබෙන්නේ ගෙවන සැලසුම්වල පමණි. අපි ඔබට සතිපතා සාරාංශය දිගටම එවන අතර, ඔබ upgrade කළ වහාම දෛනික වාර්තාවලට මාරු කරන්නම්. |
| 376 | See plans | සැලසුම් බලන්න |
| 377 | WhatsApp reports aren't switched on yet — we'll start sending as soon as they are. Your summary is always in your notifications. | WhatsApp වාර්තා තවම සක්‍රිය කර නැත — සක්‍රිය කළ වහාම අපි එවීම අරඹන්නම්. ඔබේ සාරාංශය සැමවිටම ඔබේ දැනුම්දීම්වල ඇත. |
| 378 | Last report sent | අවසන් වාර්තාව එවූයේ |
| 379 | Weekly | සතිපතා |
| 380 | One summary every 7 days. | දින 7කට වරක් එක් සාරාංශයක්. |
| 381 | Daily | දිනපතා |
| 382 | A summary every morning. | සෑම උදෑසනකම සාරාංශයක්. |
| 383 | Off | අක්‍රියයි |
| 384 | No scheduled reports. | නියමිත වාර්තා නැත. |
| 385 | Could not save | සුරැකිය නොහැකි විය |
| 386 | Pending review | සමාලෝචනය බලාපොරොත්තුවෙන් |
| 387 | Rented | කුලියට දී ඇත |
| 388 | Archived | සංරක්ෂිතයි |
| 389 | Rejected | ප්‍රතික්ෂේප කළා |
| 390 | Expired | කල් ඉකුත් වී ඇත |
| 391 | {n}BR in {city}: market average up {pct}% over the last {weeks} weeks (LKR {then} → LKR {now}) | {city} හි කාමර {n}ක නිවාසවල සාමාන්‍ය කුලිය පසුගිය සති {weeks} තුළ {pct}% කින් ඉහළ ගොස් ඇත (LKR {then} → LKR {now}) |
| 392 | {n}BR in {city}: market average down {pct}% over the last {weeks} weeks (LKR {then} → LKR {now}) | {city} හි කාමර {n}ක නිවාසවල සාමාන්‍ය කුලිය පසුගිය සති {weeks} තුළ {pct}% කින් පහළ ගොස් ඇත (LKR {then} → LKR {now}) |
| 393 | Upload Images ({n}/{max}) | ඡායාරූප උඩුගත කරන්න ({n}/{max}) |
| 394 | By submitting, you confirm that you own this property or are authorised by the owner to advertise it (and say so in the listing if you are an agent), that the details and photos are accurate and yours to use, and that the listing and its contact numbers will be shown publicly — under our Terms of Service. | ඉදිරිපත් කිරීමෙන් ඔබ තහවුරු කරන්නේ: මෙම දේපළ ඔබ සතු බව හෝ එය ප්‍රචාරය කිරීමට හිමිකරුගෙන් ඔබට බලය ලැබී ඇති බව (ඔබ නියෝජිතයෙකු නම් එය දැන්වීමේ සඳහන් කරන්න), විස්තර සහ ඡායාරූප නිවැරදි බව සහ ඒවා භාවිත කිරීමට ඔබට අයිතිය ඇති බව, සහ දැන්වීම හා එහි දුරකථන අංක ප්‍රසිද්ධියේ පෙන්වන බව — අපේ සේවා නියමයන්ට යටත්ව. |

<!-- review-sheet:end -->
