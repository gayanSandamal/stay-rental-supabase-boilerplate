# Easy Rent Facebook page kit

Images and captions for the Easy Rent Facebook page (facebook.com/profile.php?id=61591091318155) and its next
two to three weeks of posts. Images are in [`images/`](images/). Rebuild them after any copy or logo change with
`python3 marketing/facebook/build.py`. It needs Chrome, Edge or Brave, plus internet for the fonts.

> **This version assumes the code fixes in [`docs/market-position-2026-11.md`](../../docs/market-position-2026-11.md)
> §4 have shipped.** Several posts show features that don't exist yet. Before posting each one, tick its line in
> [§4 Before you publish](#4-before-you-publish). A post that shows a feature people can't find on the site does
> more harm than no post.

## What we say, and what we don't

Brokers and agents are expected to be a main source of income, and commission terms aren't settled, so this kit
never promises anything about commission or middlemen. Use only these claims:

- **Free to list.** No listing fee, and unlimited listings (`LISTING_LIMITS` is 999999 on every plan).
- **Free to search and contact.** Renters browse, view details and call or WhatsApp without paying, and without an account.
- **Checked and stamped.** Every contact number is verified on WhatsApp, every listing is reviewed before it goes
  live, and listings and our social posts carry **"WhatsApp verified"** and **"Reviewed by Easy Rent"** stamps.
- **List by WhatsApp, and we ask the rest.** Owners send photos and the address. We ask about power, water and fiber,
  then list it.
- **Brokers welcome.** Brokers can send all their properties on WhatsApp, and get a **free "Verified agent" badge**.
- **Rental-specific search:** power backup, water source, fiber internet, with ready-made pages like "solar homes in
  Colombo".
- **Rent safely.** Every listing shows simple scam-safety tips.
- **Weekly report.** Landlords get a WhatsApp report on how many people saw their listing.
- **Short and long-term rentals.** Mostly monthly, but owners can mark a place as a short-term rental.

**Never say:** "no commission", "no brokers", "no middlemen", "direct from the owner", or "100% free" / "free of
charge" for the whole platform. Also never "affordable", "budget friendly" or "best value".

## 1. Images

| File | Use | Size | Needs |
| --- | --- | --- | --- |
| `profile-picture-720.png` | Profile picture (Facebook crops it to a circle) | 720 × 720 | |
| `cover-photo-hero-1640x624.png` | **Recommended cover.** "ගෙදර හොයන එක, දැන් ලේසියි." ("Finding a home is easy now.") over a golden-hour street with the lights on, plus two stamped listing cards. Checked at the phone crop (middle 1100px) | 1640 × 624 | Stamps on cards |
| `cover-photo-1640x624.png` | Simpler alternative cover | 1640 × 624 | Stamps on cards |
| `post-1-launch.png` | Intro post. Pin it | 1080 × 1080 | |
| `post-2-whatsapp-list.png` | Owners: send photos, we ask the rest and list it | 1080 × 1080 | Intake asks power/water/fiber |
| `post-3-power-water-fiber.png` | Power backup, water and fiber search | 1080 × 1080 | Feature pages |
| `post-4-brokers.png` | Brokers: send all your properties, free Verified agent badge | 1080 × 1080 | Agent badge, bulk WhatsApp |
| `post-5-direct-contact.png` | Renters: found a place? Call or WhatsApp directly | 1080 × 1080 | Stamps on cards |
| `post-6-checked.png` | Checked before it goes live | 1080 × 1080 | "Reviewed" stamp |
| `post-7-safety-tips.png` | Renting safely: four things to remember | 1080 × 1080 | Safety tips on listings |
| `post-8-weekly-report.png` | Landlords: a weekly WhatsApp report on your views | 1080 × 1080 | Reports switched on |

Everything shown is an illustration. That includes the Nugegoda apartment, the four listings on post 4 and "Nimal's"
report on post 8 (412 views, up 18%), which are example numbers, not real data. The house pictures are drawn, not stock
photos.

## 2. Page details

**Intro** (Facebook allows 101 characters). It currently reads "Affordable, verified rentals…", so replace it:

- English: `Houses & apartments for rent in Sri Lanka. Free to list, free to search. Every number verified.`
- Sinhala: `ලංකාවේ ගෙවල් කුලියට. දැන්වීම් දාන්න නොමිලේ, හොයන්නත් නොමිලේ.`

**Category:** Property (keep). Add "Real estate service" and "Website" as extra categories.

**About / description:**

> Easy Rent is a rental marketplace for Sri Lanka: houses, apartments and annexes, short-term or long-term.
>
> • Free to list. No listing fee, and no limit on how many properties you post.
> • Owners: WhatsApp us the photos and address on 077 071 1939. We ask about power, water and fiber, and list it for you.
> • Brokers and agents: send all your properties on WhatsApp and we list them, with a free Verified agent badge.
> • Renters: search, view full details and call or WhatsApp the advertiser. Free, and you don't even need an account.
> • Search by what matters here: power backup (generator, solar, UPS), water source (mains, tank, borehole) and fiber internet.
> • Checked and stamped: every number is verified on WhatsApp, every listing is reviewed before it goes live, and each one shows simple tips for renting safely.
>
> easyrent.lk

> Easy Rent කියන්නේ ලංකාවේ ගෙවල් කුලියට දෙන්න සහ ගන්න තැනක්. කෙටි කාලෙට වුණත්, දිගු කාලෙට වුණත්.
> දැන්වීම් දාන්න ගාස්තුවක් නෑ, ගණන් සීමාවකුත් නෑ. ගෙවල් අයිතිකාරයන්ටත් බ්‍රෝකර්ලාටත් ඒජන්සිවලටත් පුළුවන්.
> ෆොටෝ ටිකයි ලිපිනයයි 077 071 1939 ට WhatsApp කරන්න, ඉතුරු ටික අපි අහගෙන දැන්වීම දාලා දෙන්නම්.
> හැම අංකයක්ම WhatsApp එකෙන් තහවුරු කරලා, හැම දැන්වීමක්ම අපේ කණ්ඩායම බලලා තමයි පළ කරන්නේ.

**Action button:** "Send WhatsApp message" to 077 071 1939.

**Messenger greeting:**
`ආයුබෝවන්! Easy Rent ගැන ඕනම දෙයක් අහන්න. Hello! Ask us anything about renting or listing on Easy Rent.`

**Messenger FAQs** (instant replies):

| Question | Answer |
| --- | --- |
| Does it cost anything to list? / දැන්වීමක් දාන්න කීයද? | Listing is free, and you can post as many properties as you like. |
| How do I list my house? / ගෙදර දාන්නේ කොහොමද? | WhatsApp the photos and address to 077 071 1939. We'll ask a couple of quick questions and list it for you. Or post it yourself at easyrent.lk. |
| I'm a broker / agent. / මම බ්‍රෝකර් කෙනෙක්. | Welcome. Send all your properties on WhatsApp to 077 071 1939 and we'll list them. You also get a free Verified agent badge. |
| Are the listings checked? / දැන්වීම් චෙක් කරනවද? | Every contact number is verified on WhatsApp, and every listing is reviewed before it goes live. Look for the "WhatsApp verified" and "Reviewed by Easy Rent" stamps. |
| How do I rent safely? / ආරක්ෂිතව කුලියට ගන්නේ කොහොමද? | Never pay an advance before you see the house. Visit it in person, get a written agreement and a receipt, and look for the WhatsApp verified stamp. |
| Short stays? / කෙටි කාලෙකට? | Yes. Owners can list a place as a short-term rental, and renters can search for those. |

Don't quote commission rates or broker terms in instant replies. Handle those in a conversation once they're decided.

## 3. Posts

Post one a day or every other day, in order, and pin post 1. Each caption is Sinhala first, then English. Keep the
link in the post so people can tap straight through.

**Post 1, intro** (`post-1-launch.png`, pin it)

> ලංකාවේ ගෙවල් කුලියට, එකම තැනකින් 🏠🇱🇰
> දැන්වීම් දාන්න ගාස්තුවක් නෑ. ගෙවල් හොයන්නත් නොමිලේ. හැම අංකයක්ම WhatsApp එකෙන් තහවුරු කරලා.
> කෙටි කාලෙට වුණත්, දිගු කාලෙට වුණත් කුලියට.
>
> Houses and apartments for rent in Sri Lanka, from owners and agents. Free to list, free to search, and every
> number verified on WhatsApp. Short or long-term.
>
> 👉 https://easyrent.lk
> #EasyRent #SriLanka #HouseForRent #RentInSriLanka #ගෙවල්කුලියට

**Post 2, list it over WhatsApp** (`post-2-whatsapp-list.png`)

> ගෙදර කුලියට දෙන්නද හිතන් ඉන්නේ? 📸
> ෆොටෝ ටිකයි ලිපිනයයි 077 071 1939 ට WhatsApp කරන්න. කරන්ට් බැකප්, වතුර, ෆයිබර් ගැන අපි අහගන්නම්.
> ඊට පස්සේ චෙක් කරලා easyrent.lk එකේ දාලා ලින්ක් එක එවන්නම්. දැන්වීම දාන්න ගාස්තුවක් නෑ.
>
> Renting out a house? WhatsApp the photos and address to 077 071 1939. We'll ask about power backup, water and fiber,
> check it, put it on easyrent.lk and send you the link. Listing is free.
>
> 👉 https://wa.me/94770711939
> #EasyRent #Landlord #HouseForRent #SriLanka

**Post 3, power, water, fiber** (`post-3-power-water-fiber.png`)

> කරන්ට් ගියත් ලයිට් තියෙන ගෙයක් ඕනද? ⚡💧📶
> ජෙනරේටර්, සෝලර් හෝ UPS තියෙන ගෙවල්, වතුර එන විදිහ (මේන්ස්, ටැංකිය, නළ ළිඳ), ෆයිබර් ඉන්ටර්නෙට් තියෙනවද කියලා
> කලින්ම බලලා හොයන්න.
>
> Need a place that stays on in a power cut? Search by power backup (generator, solar, UPS), water source (mains,
> tank, borehole) and fiber internet before you call anyone.
>
> ☀ Solar homes in Colombo 👉 https://easyrent.lk/rentals/colombo/solar
> 📶 Fiber apartments in Nugegoda 👉 https://easyrent.lk/rentals/nugegoda/fiber
> #EasyRent #WorkFromHome #PowerCut #SriLanka #ApartmentForRent

The two feature-page links are placeholders. Swap in the real URLs once those pages ship. Repost this one, with a
fresh feature page each time, **whenever a power cut is in the news**.

**Post 4, brokers and agents** (`post-4-brokers.png`)

> බ්‍රෝකර් කෙනෙක්ද? ඒජන්සියක්ද? 🏘️
> ඔයා බලාගන්න ගෙවල් ඔක්කොම 077 071 1939 ට WhatsApp කරන්න, අපි ඔක්කොම දාලා දෙන්නම්. ගණන් සීමාවක් නෑ,
> දැන්වීම් ගාස්තුවක් නෑ. "Verified agent" බැජ් එකත් නොමිලේ.
>
> Broker or agency? WhatsApp all your properties to 077 071 1939 and we'll list them, with no limit and no listing
> fee. You also get a free Verified agent badge, and enquiries come straight to your phone or WhatsApp.
>
> 👉 https://wa.me/94770711939
> #EasyRent #RealEstateSriLanka #PropertyAgent #Broker #SriLanka

**Post 5, found a place? Call directly** (`post-5-direct-contact.png`)

> කැමති ගෙදර හම්බුණාද? කෙලින්ම කතා කරන්න 📞
> ගෙදර ගැන ඔක්කොම බලලා, දැන්වීම දාපු කෙනාට කෙලින්ම කෝල් කරන්න නැත්නම් WhatsApp කරන්න. අකවුන්ට් එකක් හදන්නවත් ඕනේ නෑ.
> "WhatsApp verified" ලකුණ තියෙන දැන්වීම් බලන්න.
>
> Found the one? See the full details, then call or WhatsApp the advertiser straight from the listing. Free, and you
> don't even need an account. Look for the WhatsApp verified stamp.
>
> 👉 https://easyrent.lk/listings
> #EasyRent #HouseForRent #Colombo #SriLanka #ගෙවල්කුලියට

**Post 6, checked before it goes live** (`post-6-checked.png`)

> පළ වෙන්න කලින්ම අපි චෙක් කරනවා ✅
> දැන්වීම දාන කෙනාගේ අංකය WhatsApp එකෙන් තහවුරු කරනවා. හැම දැන්වීමක්ම අපේ කණ්ඩායම බලලා තමයි පළ කරන්නේ.
> ඊට පස්සේ "Reviewed by Easy Rent" ලකුණත් එක්ක පළ වෙනවා.
>
> Checked before it goes live. Every contact number is verified on WhatsApp, and every listing passes automated
> checks and a review by our team. Then it goes live with a "Reviewed by Easy Rent" stamp.
>
> 👉 https://easyrent.lk
> #EasyRent #RentSafe #SriLanka #HouseForRent

**Post 7, rent safely** (`post-7-safety-tips.png`)

> ගෙයක් කුලියට ගන්න කලින්, මේ 4 මතක තියාගන්න 🔒
> ❌ ගෙදර බලන්න කලින් ඇඩ්වාන්ස් ගෙවන්න එපා.
> ✅ ගෙදරට ගිහින්ම බලන්න.
> ✅ ලිඛිත ගිවිසුමක් සහ ඩිපොසිට් එකට රිසිට් එකක් ගන්න.
> ✅ Easy Rent එකේ "WhatsApp verified" ලකුණ බලන්න.
> සැක හිතෙන දැන්වීමක් දැක්කොත් අපිට කියන්න.
>
> Renting safely: never pay an advance before you see the house. Visit in person, get a written agreement and a
> receipt for the deposit, and look for the WhatsApp verified stamp. Seen a suspicious ad? Tell us.
>
> 👉 https://easyrent.lk
> #EasyRent #RentSafe #ScamAlert #SriLanka

Share this one widely. It's useful even to people who never use Easy Rent, which is how a page grows.

**Post 8, weekly report** (`post-8-weekly-report.png`)

> ඔයාගේ ගෙදර කීදෙනෙක් බැලුවද? 📊
> Easy Rent එකේ දැන්වීමක් තියෙනවා නම්, හැම සතියෙම WhatsApp එකට රිපෝට් එකක් එනවා: කීදෙනෙක් බැලුවද, කලින් සතියට
> වඩා වැඩිද අඩුද, හොඳටම යන්නේ මොන ගෙදරද කියලා. ඕනම වෙලාවක STOP කියලා නවත්තන්න පුළුවන්.
>
> Have a listing on Easy Rent? Every week we WhatsApp you how many people saw it, whether that's up or down on last
> week, and which of your properties is doing best. Reply STOP any time to turn it off.
>
> 👉 https://easyrent.lk
> #EasyRent #Landlord #SriLanka

## 4. Before you publish

Tick each line before posting the image next to it. Check on **easyrent.lk**, not a preview.

- [ ] **Website copy:** no "no commission", "no middlemen" or "100% free" left anywhere. *(all posts)*
- [ ] **Stamps:** listing cards and auto-posted social posts show "WhatsApp verified" and "Reviewed by Easy Rent". *(cover, posts 5, 6)*
- [ ] **Intake asks power, water and fiber:** send a test listing to 077 071 1939 and see the question. It must stay within the two-rounds rule. *(post 2)*
- [ ] **Feature pages live:** replace the placeholder links in post 3 with real URLs. *(post 3)*
- [ ] **Verified agent badge** exists, is free, and ops know how to grant it. *(post 4)*
- [ ] **Bulk WhatsApp for brokers:** one sender can submit several properties without them merging into one. *(post 4)*
- [ ] **Safety tips** show on every listing page. *(post 7)*
- [ ] **Landlord reports on:** `enableLandlordReports` is on in Back Office → Settings and the report template is approved by Meta. *(post 8)*
- [ ] WhatsApp intake is answering on 077 071 1939. *(posts 2, 4)*
- [ ] Have a native speaker skim the Sinhala once before boosting.
